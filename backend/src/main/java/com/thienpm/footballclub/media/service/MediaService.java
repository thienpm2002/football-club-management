package com.thienpm.footballclub.media.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.event.repository.EventRepository;
import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.match.enums.MatchStatus;
import com.thienpm.footballclub.match.repository.MatchRepository;
import com.thienpm.footballclub.media.constant.MediaConstraints;
import com.thienpm.footballclub.media.dto.*;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.media.repository.MediaRepository;
import com.thienpm.footballclub.media.specification.MediaSpecification;
import com.thienpm.footballclub.media.support.MediaUrlResolver;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.storage.*;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Luồng upload: upload-url (tạo bản ghi PENDING + ticket) -> client upload thẳng lên storage
 * -> complete (stat file thật, chuyển READY).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MediaService {

    private static final Set<String> MEDIA_SORT_FIELDS = Set.of(
            "id", "createdAt", "title", "mediaType", "sizeBytes"
    );

    private final MediaRepository mediaRepository;
    private final EventRepository eventRepository;
    private final MatchRepository matchRepository;
    private final MembershipRepository membershipRepository;
    private final AuditRecordService auditRecordService;
    private final FinanceAccessPolicy accessPolicy;
    private final StorageService storageService;
    private final MediaUrlResolver urlResolver;
    private final EntityManager entityManager;

    /** Người xem: userId = null nghĩa là chưa đăng nhập. */
    private record Viewer(Long userId, boolean manager, boolean activeMember) {

        boolean anonymous() {
            return userId == null;
        }

        boolean canSeePrivate() {
            return manager || activeMember;
        }
    }

    private record MediaContext(Event event, Match match) {
    }

    // ==================== Xem ====================

    /** viewerId = null nếu chưa đăng nhập. */
    @Transactional(readOnly = true)
    public Page<MediaResponse> getMediaList(Long viewerId, MediaFilterRequest request) {
        Viewer viewer = resolveViewer(viewerId);

        Pageable pageable = PaginationHelper.toPageable(request, MEDIA_SORT_FIELDS);

        return mediaRepository
                .findAll(MediaSpecification.forViewerList(request, viewer.canSeePrivate()), pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<MediaResponse> getManagerMediaList(Long userId, ManagerMediaFilterRequest request) {
        accessPolicy.requireManager(userId);

        Pageable pageable = PaginationHelper.toPageable(request, MEDIA_SORT_FIELDS);

        return mediaRepository
                .findAll(MediaSpecification.forManagerList(request), pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public MediaResponse getMedia(Long viewerId, Long mediaId) {
        return toResponse(findViewable(mediaId, resolveViewer(viewerId)));
    }

    @Transactional(readOnly = true)
    public MediaAccessUrlResponse getAccessUrl(Long viewerId, Long mediaId) {
        Media media = findViewable(mediaId, resolveViewer(viewerId));

        if (media.getUploadStatus() != UploadStatus.READY) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_READY);
        }

        return new MediaAccessUrlResponse(
                urlResolver.originalUrl(media),
                urlResolver.thumbnailUrl(media)
        );
    }

    // ==================== Upload ====================

    /** Bước 1: tạo bản ghi PENDING và cấp ticket để client upload thẳng lên storage. */
    @Transactional
    public MediaUploadTicketResponse createUploadTicket(
            Long userId,
            CreateMediaUploadRequest request
    ) {
        // Thành viên ACTIVE hoặc manager mới được upload.
        User uploader = accessPolicy.requireManager(userId);

        MediaKind kind = request.mediaType();
        validateFile(kind, request.contentType(), request.sizeBytes());

        if (mediaRepository.countByUploadedBy_IdAndUploadStatus(userId, UploadStatus.PENDING)
                >= MediaConstraints.MAX_PENDING_PER_USER) {
            throw new BusinessException(BusinessErrorCode.MEDIA_TOO_MANY_PENDING);
        }

        MediaContext context = resolveContext(kind, request.eventId(), request.matchId());

        StorageVisibility visibility = request.visibility() != null
                ? request.visibility()
                : StorageVisibility.PUBLIC;

        Media media = new Media();
        media.setUploadedBy(uploader);
        media.setEvent(context.event());
        media.setMatch(context.match());
        media.setMediaType(kind);
        media.setStorageKey(StorageKeys.newMediaKey());
        media.setTitle(normalize(request.title()));
        media.setDescription(normalize(request.description()));
        media.setVisibility(visibility);
        media.setModerationStatus(ModerationStatus.VISIBLE);
        media.setContentType(request.contentType());
        media.setSizeBytes(request.sizeBytes());
        media.setUploadStatus(UploadStatus.PENDING);

        mediaRepository.saveAndFlush(media);

        UploadTicket ticket = storageService.createUploadTicket(new UploadRequest(
                media.getStorageKey(),
                kind,
                visibility,
                request.contentType(),
                request.sizeBytes(),
                MediaConstraints.ALLOWED_CONTENT_TYPES.get(kind)
        ));

        log.info("[MEDIA] Cấp ticket upload. mediaId={}, userId={}, kind={}, sizeBytes={}",
                media.getId(), userId, kind, request.sizeBytes());

        return new MediaUploadTicketResponse(media.getId(), ticket);
    }

    /** Bước 2: hỏi storage về file thật rồi mới chuyển READY. Gọi lại khi đã READY trả kết quả cũ. */
    @Transactional
    public MediaResponse completeUpload(Long userId, Long mediaId) {
        User user = accessPolicy.requireManager(userId);

        Media media = mediaRepository.findByIdForUpdate(mediaId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND));

        // Chỉ người upload được xác nhận; người khác coi như không thấy.
        if (media.getModerationStatus() == ModerationStatus.DELETED || !isOwner(media, userId)) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND);
        }

        if (media.getUploadStatus() == UploadStatus.READY) {
            return toResponse(media);
        }

        MediaKind kind = media.getMediaType();

        StoredObject stored = storageService
                .stat(media.getStorageKey(), kind, media.getVisibility())
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.FILE_NOT_UPLOADED));

        if (stored.contentType() == null
                || !MediaConstraints.ALLOWED_CONTENT_TYPES.get(kind).contains(stored.contentType())) {
            log.warn("[MEDIA] File sai loại. mediaId={}, contentType={}", mediaId, stored.contentType());
            discardUploadedFile(media);
            throw new BusinessException(BusinessErrorCode.MEDIA_INVALID_TYPE);
        }

        if (stored.sizeBytes() <= 0 || stored.sizeBytes() > MediaConstraints.maxSizeBytes(kind)) {
            log.warn("[MEDIA] File quá dung lượng. mediaId={}, sizeBytes={}", mediaId, stored.sizeBytes());
            discardUploadedFile(media);
            throw new BusinessException(BusinessErrorCode.MEDIA_TOO_LARGE);
        }

        // Ghi đè lời khai của client bằng thông tin file thật.
        media.setContentType(stored.contentType());
        media.setSizeBytes(stored.sizeBytes());

        boolean validDimensions = stored.width() != null && stored.height() != null
                && stored.width() > 0 && stored.height() > 0;
        media.setWidth(validDimensions ? stored.width() : null);
        media.setHeight(validDimensions ? stored.height() : null);

        // chk_media_duration: chỉ VIDEO mới có thời lượng.
        media.setDurationSeconds(kind == MediaKind.VIDEO ? stored.durationSeconds() : null);

        media.setUploadStatus(UploadStatus.READY);

        mediaRepository.saveAndFlush(media);
        entityManager.refresh(media);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("mediaType", kind.name());
        summary.put("contentType", media.getContentType());
        summary.put("sizeBytes", media.getSizeBytes());
        summary.put("eventId", media.getEvent() == null ? null : media.getEvent().getId());
        summary.put("matchId", media.getMatch() == null ? null : media.getMatch().getId());

        auditRecordService.record(
                user,
                AuditAction.MEDIA_UPLOADED,
                AuditTargetType.MEDIA,
                media.getId(),
                snapshot(media),
                null,
                summary
        );

        log.info("[MEDIA] Upload hoàn tất. mediaId={}, userId={}, sizeBytes={}",
                media.getId(), userId, media.getSizeBytes());

        return toResponse(media);
    }

    // ==================== Sửa / xóa ====================

    @Transactional
    public MediaResponse updateMedia(Long userId, Long mediaId, UpdateMediaRequest request) {
        User user = accessPolicy.requireManager(userId);

        Media media = findMutable(mediaId);

        String newTitle = request.title() != null ? normalize(request.title()) : media.getTitle();
        String newDescription = request.description() != null
                ? normalize(request.description()) : media.getDescription();

        Map<String, Object> changes = new LinkedHashMap<>();
        addChange(changes, "title", media.getTitle(), newTitle);
        addChange(changes, "description", media.getDescription(), newDescription);

        if (changes.isEmpty()) {
            return toResponse(media);
        }

        media.setTitle(newTitle);
        media.setDescription(newDescription);

        mediaRepository.saveAndFlush(media);
        entityManager.refresh(media);

        auditRecordService.record(
                user,
                AuditAction.MEDIA_UPDATED,
                AuditTargetType.MEDIA,
                media.getId(),
                snapshot(media),
                null,
                changes
        );

        log.info("[MEDIA] Cập nhật media. mediaId={}, userId={}, changedFields={}",
                mediaId, userId, changes.keySet());

        return toResponse(media);
    }

    /** Xóa mềm: giữ nguyên file trên storage để manager còn khôi phục được. */
    @Transactional
    public void deleteMedia(Long userId, Long mediaId) {
        User user = accessPolicy.requireManager(userId);

        Media media = findMutable(mediaId);

        ModerationStatus oldStatus = media.getModerationStatus();
        media.setModerationStatus(ModerationStatus.DELETED);

        auditRecordService.record(
                user,
                AuditAction.MEDIA_DELETED,
                AuditTargetType.MEDIA,
                media.getId(),
                snapshot(media),
                null,
                statusChange(oldStatus, ModerationStatus.DELETED)
        );

        log.warn("[MEDIA] Xóa mềm media. mediaId={}, userId={}, previousStatus={}",
                mediaId, userId, oldStatus);
    }

    // ==================== Ảnh trang chủ ====================

    /** Public. Chưa chọn, hoặc ảnh đã ẩn/xóa/đổi PRIVATE thì trả null để frontend dùng ảnh mặc định. */
    @Transactional(readOnly = true)
    public HomeHeroResponse getHomeHero() {
        return mediaRepository
                .findFirstByHomeHeroTrueAndMediaTypeAndVisibilityAndModerationStatusAndUploadStatusOrderByIdDesc(
                        MediaKind.IMAGE,
                        StorageVisibility.PUBLIC,
                        ModerationStatus.VISIBLE,
                        UploadStatus.READY
                )
                .map(media -> new HomeHeroResponse(
                        media.getId(),
                        storageService.publicUrl(media.getStorageKey(), MediaKind.IMAGE, ImageVariant.COVER),
                        media.getTitle()
                ))
                .orElse(null);
    }

    @Transactional
    public MediaResponse setHomeHero(Long userId, Long mediaId) {
        User manager = accessPolicy.requireManager(userId);

        Media media = findMutable(mediaId);

        boolean eligible = media.getMediaType() == MediaKind.IMAGE
                && media.getVisibility() == StorageVisibility.PUBLIC
                && media.getModerationStatus() == ModerationStatus.VISIBLE
                && media.getUploadStatus() == UploadStatus.READY;

        if (!eligible) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_HERO_ELIGIBLE);
        }

        if (!media.isHomeHero()) {
            mediaRepository.clearHomeHeroExcept(mediaId);
            media.setHomeHero(true);

            mediaRepository.saveAndFlush(media);
            entityManager.refresh(media);

            Map<String, Object> changes = new LinkedHashMap<>();
            addChange(changes, "homeHero", false, true);

            auditRecordService.record(
                    manager,
                    AuditAction.MEDIA_UPDATED,
                    AuditTargetType.MEDIA,
                    media.getId(),
                    snapshot(media),
                    null,
                    changes
            );

            log.info("[MEDIA] Đặt ảnh trang chủ. mediaId={}, userId={}", mediaId, userId);
        }

        return toResponse(media);
    }

    @Transactional
    public MediaResponse unsetHomeHero(Long userId, Long mediaId) {
        User manager = accessPolicy.requireManager(userId);

        Media media = findMutable(mediaId);

        if (media.isHomeHero()) {
            media.setHomeHero(false);

            mediaRepository.saveAndFlush(media);
            entityManager.refresh(media);

            Map<String, Object> changes = new LinkedHashMap<>();
            addChange(changes, "homeHero", true, false);

            auditRecordService.record(
                    manager,
                    AuditAction.MEDIA_UPDATED,
                    AuditTargetType.MEDIA,
                    media.getId(),
                    snapshot(media),
                    null,
                    changes
            );

            log.info("[MEDIA] Bỏ ảnh trang chủ. mediaId={}, userId={}", mediaId, userId);
        }

        return toResponse(media);
    }

    // ==================== Kiểm duyệt (manager) ====================

    @Transactional
    public void hideMedia(Long userId, Long mediaId, MediaModerationRequest request) {
        User manager = accessPolicy.requireManager(userId);

        Media media = findForUpdate(mediaId);

        if (media.getModerationStatus() != ModerationStatus.VISIBLE) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_HIDEABLE);
        }

        ModerationStatus oldStatus = media.getModerationStatus();
        media.setModerationStatus(ModerationStatus.HIDDEN);

        String reason = request == null ? null : normalize(request.reason());

        auditRecordService.record(
                manager,
                AuditAction.MEDIA_HIDDEN,
                AuditTargetType.MEDIA,
                media.getId(),
                snapshot(media),
                reason,
                statusChange(oldStatus, ModerationStatus.HIDDEN)
        );

        log.warn("[MEDIA] Ẩn media. mediaId={}, managerId={}, reason={}", mediaId, userId, reason);
    }

    /** Khôi phục media đang HIDDEN hoặc đã bị xóa mềm. */
    @Transactional
    public void restoreMedia(Long userId, Long mediaId, MediaModerationRequest request) {
        User manager = accessPolicy.requireManager(userId);

        Media media = findForUpdate(mediaId);

        if (media.getModerationStatus() == ModerationStatus.VISIBLE) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_RESTORABLE);
        }

        ModerationStatus oldStatus = media.getModerationStatus();
        media.setModerationStatus(ModerationStatus.VISIBLE);

        String reason = request == null ? null : normalize(request.reason());

        auditRecordService.record(
                manager,
                AuditAction.MEDIA_RESTORED,
                AuditTargetType.MEDIA,
                media.getId(),
                snapshot(media),
                reason,
                statusChange(oldStatus, ModerationStatus.VISIBLE)
        );

        log.info("[MEDIA] Khôi phục media. mediaId={}, managerId={}, previousStatus={}",
                mediaId, userId, oldStatus);
    }

    // ==================== Helpers ====================

    /** Dùng cho module bình luận: trả media nếu người xem có quyền xem, ngược lại ném lỗi như khi xem media. */
    @Transactional(readOnly = true)
    public Media getViewableMedia(Long viewerId, Long mediaId) {
        return findViewable(mediaId, resolveViewer(viewerId));
    }

    private Viewer resolveViewer(Long userId) {
        if (userId == null) {
            return new Viewer(null, false, false);
        }

        User user = accessPolicy.requireUser(userId);

        boolean manager = accessPolicy.isClubManager(user);
        boolean activeMember = manager
                || membershipRepository.existsByUser_IdAndStatus(userId, MembershipStatus.ACTIVE);

        return new Viewer(userId, manager, activeMember);
    }

    /**
     * - Manager xem được tất cả, kể cả DELETED.
     * - Người upload xem được media của mình (kể cả PENDING / HIDDEN).
     * - Người khác chỉ xem được media READY + VISIBLE; PRIVATE thì phải là thành viên ACTIVE.
     */
    private boolean canView(Media media, Viewer viewer) {
        if (media.getModerationStatus() == ModerationStatus.DELETED) {
            return viewer.manager();
        }

        if (viewer.manager()) {
            return true;
        }

        if (!viewer.anonymous() && isOwner(media, viewer.userId())) {
            return true;
        }

        if (media.getUploadStatus() != UploadStatus.READY
                || media.getModerationStatus() != ModerationStatus.VISIBLE) {
            return false;
        }

        return media.getVisibility() == StorageVisibility.PUBLIC || viewer.canSeePrivate();
    }

    private Media findViewable(Long mediaId, Viewer viewer) {
        Media media = mediaRepository.findById(mediaId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND));

        if (canView(media, viewer)) {
            return media;
        }

        // Media riêng tư đang hiển thị: báo thiếu đăng nhập / thiếu quyền thay vì "không tìm thấy".
        boolean privateAndShown = media.getVisibility() == StorageVisibility.PRIVATE
                && media.getUploadStatus() == UploadStatus.READY
                && media.getModerationStatus() == ModerationStatus.VISIBLE;

        if (privateAndShown) {
            throw new BusinessException(viewer.anonymous()
                    ? BusinessErrorCode.UNAUTHENTICATED
                    : BusinessErrorCode.FORBIDDEN);
        }

        throw new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND);
    }

    private Media findForUpdate(Long mediaId) {
        return mediaRepository.findByIdForUpdate(mediaId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND));
    }

    /** Media chưa bị xóa; quyền manager đã được kiểm tra ở nơi gọi. */
    private Media findMutable(Long mediaId) {
        Media media = findForUpdate(mediaId);

        if (media.getModerationStatus() == ModerationStatus.DELETED) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND);
        }

        return media;
    }

    private boolean isOwner(Media media, Long userId) {
        return Objects.equals(media.getUploadedBy().getId(), userId);
    }

    private void validateFile(MediaKind kind, String contentType, long sizeBytes) {
        if (!MediaConstraints.ALLOWED_CONTENT_TYPES.get(kind).contains(contentType)) {
            throw new BusinessException(BusinessErrorCode.MEDIA_INVALID_TYPE);
        }

        if (sizeBytes > MediaConstraints.maxSizeBytes(kind)) {
            throw new BusinessException(BusinessErrorCode.MEDIA_TOO_LARGE);
        }
    }

    /** Chỉ có matchId thì lấy eventId từ trận; có cả hai thì phải khớp nhau. */
    private MediaContext resolveContext(MediaKind kind, Long eventId, Long matchId) {
        if (matchId != null) {
            // Ảnh luôn thuộc về sự kiện; chỉ video mới gắn riêng vào một trận.
            if (kind != MediaKind.VIDEO) {
                throw new BusinessException(BusinessErrorCode.MEDIA_MATCH_VIDEO_ONLY);
            }

            Match match = matchRepository.findById(matchId)
                    .orElseThrow(() -> new BusinessException(BusinessErrorCode.MATCH_NOT_FOUND));

            Event event = match.getEvent();

            if (eventId != null && !eventId.equals(event.getId())) {
                throw new BusinessException(BusinessErrorCode.MEDIA_CONTEXT_INVALID);
            }

            // Chỉ trận đã nhập kết quả mới được gắn media.
            if (match.getStatus() != MatchStatus.COMPLETED) {
                throw new BusinessException(BusinessErrorCode.MEDIA_MATCH_NOT_COMPLETED);
            }

            return new MediaContext(event, match);
        }

        if (eventId != null) {
            Event event = eventRepository.findById(eventId)
                    .orElseThrow(() -> new BusinessException(BusinessErrorCode.EVENT_NOT_FOUND));

            return new MediaContext(event, null);
        }

        return new MediaContext(null, null);
    }

    private void discardUploadedFile(Media media) {
        storageService.delete(media.getStorageKey(), media.getMediaType(), media.getVisibility());
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private void addChange(Map<String, Object> changes, String field, Object before, Object after) {
        if (Objects.equals(before, after)) {
            return;
        }

        Map<String, Object> change = new LinkedHashMap<>();
        change.put("before", before == null ? null : before.toString());
        change.put("after", after == null ? null : after.toString());
        changes.put(field, change);
    }

    private Map<String, Object> statusChange(ModerationStatus before, ModerationStatus after) {
        return Map.of("moderationStatus", Map.of(
                "before", before.name(),
                "after", after.name()
        ));
    }

    private AuditTargetSnapshot snapshot(Media media) {
        String name = media.getTitle() != null ? media.getTitle() : "Media #" + media.getId();
        return new AuditTargetSnapshot(name, null, media.getModerationStatus().name());
    }

    private MediaResponse toResponse(Media media) {
        return new MediaResponse(
                media.getId(),
                media.getUploadedBy().getId(),
                media.getEvent() == null ? null : media.getEvent().getId(),
                media.getMatch() == null ? null : media.getMatch().getId(),
                media.getMediaType(),
                media.getTitle(),
                media.getDescription(),
                media.getVisibility(),
                media.getModerationStatus(),
                media.getUploadStatus(),
                media.getContentType(),
                media.getSizeBytes(),
                media.getWidth(),
                media.getHeight(),
                media.getDurationSeconds(),
                urlResolver.originalUrl(media),
                urlResolver.thumbnailUrl(media),
                urlResolver.previewUrl(media),
                media.isHomeHero(),
                media.getCreatedAt(),
                media.getUpdatedAt()
        );
    }
}
