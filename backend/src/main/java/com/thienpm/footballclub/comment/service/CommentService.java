package com.thienpm.footballclub.comment.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.comment.dto.*;
import com.thienpm.footballclub.comment.entity.Comment;
import com.thienpm.footballclub.comment.enums.CommentStatus;
import com.thienpm.footballclub.comment.repository.CommentRepository;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import org.springframework.data.domain.PageRequest;

import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.media.service.MediaService;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.time.LocalDateTime;
import java.util.function.Function;

@Slf4j
@Service
@RequiredArgsConstructor
public class CommentService {

    private static final int DEFAULT_PAGE_SIZE = 10;
    private static final Set<CommentStatus> PUBLIC_STATUSES = EnumSet.of(CommentStatus.VISIBLE);
    private static final Set<CommentStatus> MANAGER_STATUSES =
            EnumSet.of(CommentStatus.VISIBLE, CommentStatus.HIDDEN);

    private final CommentRepository commentRepository;
    private final MembershipRepository membershipRepository;

    private final MediaService mediaService;
    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;
    private final AvatarUrlResolver avatarUrlResolver;

    private final EntityManager entityManager;
    private final FinanceAccessPolicy accessPolicy;

    // ==================== Đọc ====================

    @Transactional(readOnly = true)
    public CommentListResponse getComments(Long viewerId, Long mediaId, CommentCursorRequest request) {
        validateCursor(request);

        Media media = mediaService.getViewableMedia(viewerId, mediaId);
        requireCommentable(media);

        boolean manager = isManager(viewerId);
        int size = normalizePageSize(request.size());

        List<Comment> found = commentRepository.findNextRoots(
                mediaId,
                statusesFor(manager),
                CommentStatus.VISIBLE,
                request.cursorCreatedAt(),
                request.cursorId(),
                PageRequest.of(0, size + 1)
        );

        List<Comment> content = found.size() > size ? found.subList(0, size) : found;

        Map<Long, Long> replyCounts = replyCounts(
                content.stream().map(Comment::getId).toList(), manager);

        return toListResponse(found, size,
                c -> toResponse(c, viewerId, manager, replyCounts.getOrDefault(c.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public CommentResponse getComment(Long viewerId, Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND));

        Media media = mediaService.getViewableMedia(viewerId, comment.getMedia().getId());
        requireCommentable(media);

        return toResponse(comment, viewerId, isManager(viewerId), 0L);
    }

    @Transactional(readOnly = true)
    public CommentListResponse getReplies(Long viewerId, Long commentId, CommentCursorRequest request) {
        validateCursor(request);

        Comment root = commentRepository.findById(commentId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND));

        if (root.getParentComment() != null) {
            throw new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND);
        }

        Long mediaId = root.getMedia().getId();
        Media media = mediaService.getViewableMedia(viewerId, mediaId);
        requireCommentable(media);

        boolean manager = isManager(viewerId);
        int size = normalizePageSize(request.size());

        List<Comment> found = commentRepository.findNextReplies(
                commentId,
                mediaId,
                statusesFor(manager),
                request.cursorCreatedAt(),
                request.cursorId(),
                PageRequest.of(0, size + 1)
        );

        return toListResponse(found, size, c -> toResponse(c, viewerId, manager, 0L));
    }

    // ==================== Ghi ====================

    @Transactional
    public CommentResponse createComment(Long userId, Long mediaId, CreateCommentRequest request) {
        User user = accessPolicy.requireUser(userId);

        Media media = mediaService.getViewableMedia(userId, mediaId);
        requireCommentable(media);

        boolean manager = accessPolicy.isClubManager(user);
        if (!manager && !membershipRepository.existsByUser_IdAndStatus(userId, MembershipStatus.ACTIVE)) {
            throw new BusinessException(BusinessErrorCode.COMMENT_MEMBERS_ONLY);
        }

        if (media.getUploadStatus() != UploadStatus.READY
                || media.getModerationStatus() != ModerationStatus.VISIBLE) {
            throw new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND);
        }

        Comment comment = new Comment();
        comment.setMedia(media);
        comment.setAuthor(user);
        comment.setContent(request.content().trim());
        comment.setStatus(CommentStatus.VISIBLE);

        if (request.parentCommentId() != null) {
            Comment target = commentRepository.findByIdAndMedia(request.parentCommentId(), mediaId)
                    .orElseThrow(() -> new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND));

            if (target.getStatus() != CommentStatus.VISIBLE) {
                throw new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND);
            }

            if (target.getParentComment() == null) {
                // Trả lời bình luận gốc.
                comment.setParentComment(target);
            } else {
                // Trả lời một câu trả lời: gắn vào gốc, ghi lại người được nhắc.
                comment.setParentComment(target.getParentComment());
                comment.setReplyToUser(target.getAuthor());
            }
        }

        commentRepository.saveAndFlush(comment);
        entityManager.refresh(comment);

        notifyReply(user, comment);

        log.info("[COMMENT] Tạo bình luận. commentId={}, mediaId={}, userId={}, parentId={}",
                comment.getId(), mediaId, userId,
                comment.getParentComment() == null ? null : comment.getParentComment().getId());

        return toResponse(comment, userId, manager, 0L);
    }

    /** Tác giả xóa bình luận của mình, hoặc manager xóa bất kỳ bình luận chưa bị xóa. */
    @Transactional
    public void deleteComment(Long userId, Long commentId) {
        User user = accessPolicy.requireUser(userId);
        boolean manager = accessPolicy.isClubManager(user);

        Comment comment = findForUpdate(commentId);

        boolean owner = Objects.equals(comment.getAuthor().getId(), userId);

        if (comment.getStatus() == CommentStatus.DELETED) {
            throw new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND);
        }

        // Người thường chỉ xóa được bình luận của mình khi nó đang hiển thị.
        if (!manager && !(owner && comment.getStatus() == CommentStatus.VISIBLE)) {
            throw new BusinessException(owner
                    ? BusinessErrorCode.COMMENT_NOT_FOUND
                    : BusinessErrorCode.FORBIDDEN);
        }

        CommentStatus oldStatus = comment.getStatus();
        comment.setStatus(CommentStatus.DELETED);
        comment.setDeletedAt(LocalDateTime.now());

        // Chỉ ghi audit khi manager xóa bình luận của người khác.
        if (manager && !owner) {
            auditRecordService.record(
                    user,
                    AuditAction.COMMENT_DELETED,
                    AuditTargetType.COMMENT,
                    comment.getId(),
                    snapshot(comment),
                    null,
                    statusChange(oldStatus, CommentStatus.DELETED)
            );
        }

        log.info("[COMMENT] Xóa bình luận. commentId={}, userId={}, manager={}", commentId, userId, manager);
    }

    @Transactional
    public void hideComment(Long userId, Long commentId, CommentModerationRequest request) {
        User manager = accessPolicy.requireManager(userId);

        Comment comment = findForUpdate(commentId);

        if (comment.getStatus() != CommentStatus.VISIBLE) {
            throw new BusinessException(BusinessErrorCode.COMMENT_NOT_HIDEABLE);
        }

        comment.setStatus(CommentStatus.HIDDEN);

        auditRecordService.record(
                manager,
                AuditAction.COMMENT_HIDDEN,
                AuditTargetType.COMMENT,
                comment.getId(),
                snapshot(comment),
                reason(request),
                statusChange(CommentStatus.VISIBLE, CommentStatus.HIDDEN)
        );

        log.warn("[COMMENT] Ẩn bình luận. commentId={}, managerId={}", commentId, userId);
    }

    @Transactional
    public void restoreComment(Long userId, Long commentId, CommentModerationRequest request) {
        User manager = accessPolicy.requireManager(userId);

        Comment comment = findForUpdate(commentId);

        if (comment.getStatus() != CommentStatus.HIDDEN) {
            throw new BusinessException(BusinessErrorCode.COMMENT_NOT_RESTORABLE);
        }

        comment.setStatus(CommentStatus.VISIBLE);

        auditRecordService.record(
                manager,
                AuditAction.COMMENT_RESTORED,
                AuditTargetType.COMMENT,
                comment.getId(),
                snapshot(comment),
                reason(request),
                statusChange(CommentStatus.HIDDEN, CommentStatus.VISIBLE)
        );

        log.info("[COMMENT] Khôi phục bình luận. commentId={}, managerId={}", commentId, userId);
    }

    // ==================== Helpers ====================

    private CommentListResponse toListResponse(
            List<Comment> found,
            int size,
            Function<Comment, CommentResponse> mapper
    ) {
        boolean hasNext = found.size() > size;
        List<Comment> content = hasNext ? found.subList(0, size) : found;

        CommentCursorResponse nextCursor = null;

        if (hasNext && !content.isEmpty()) {
            Comment last = content.getLast();
            nextCursor = new CommentCursorResponse(last.getCreatedAt(), last.getId());
        }

        return new CommentListResponse(
                content.stream().map(mapper).toList(),
                nextCursor,
                hasNext
        );
    }

    private void validateCursor(CommentCursorRequest request) {
        if ((request.cursorCreatedAt() == null) != (request.cursorId() == null)) {
            throw new BusinessException(BusinessErrorCode.INVALID_COMMENT_CURSOR);
        }
    }

    private int normalizePageSize(Integer requestedSize) {
        return requestedSize == null ? DEFAULT_PAGE_SIZE : requestedSize;
    }

    /** Chỉ video của trận đấu mới có bình luận. */
    private void requireCommentable(Media media) {
        if (media.getMediaType() != MediaKind.VIDEO || media.getMatch() == null) {
            throw new BusinessException(BusinessErrorCode.COMMENT_MEDIA_NOT_SUPPORTED);
        }
    }

    /** Báo cho tác giả của bình luận được trả lời (không báo khi tự trả lời chính mình). */
    private void notifyReply(User actor, Comment reply) {
        if (reply.getParentComment() == null) {
            return;
        }

        // Người được trả lời: người được @ nếu có, nếu không thì tác giả bình luận gốc.
        User recipient = reply.getReplyToUser() != null
                ? reply.getReplyToUser()
                : reply.getParentComment().getAuthor();

        if (Objects.equals(recipient.getId(), actor.getId())) {
            return;
        }

        notificationService.createNotification(
                recipient,
                actor,
                NotificationType.COMMENT_REPLIED,
                "Có người trả lời bình luận của bạn",
                actor.getDisplayName() + " đã trả lời bình luận của bạn: \"" + preview(reply.getContent()) + "\"",
                NotificationResourceType.COMMENT,
                reply.getId()
        );
    }

    private String preview(String content) {
        return content.length() <= 100 ? content : content.substring(0, 100) + "…";
    }

    private boolean isManager(Long viewerId) {
        return viewerId != null && accessPolicy.isClubManager(accessPolicy.requireUser(viewerId));
    }

    private Set<CommentStatus> statusesFor(boolean manager) {
        return manager ? MANAGER_STATUSES : PUBLIC_STATUSES;
    }

    private Map<Long, Long> replyCounts(Collection<Long> rootIds, boolean manager) {
        if (rootIds.isEmpty()) {
            return Map.of();
        }

        Map<Long, Long> result = new HashMap<>();
        for (Object[] row : commentRepository.countRepliesByParent(rootIds, statusesFor(manager))) {
            result.put((Long) row[0], (Long) row[1]);
        }
        return result;
    }

    private Comment findForUpdate(Long commentId) {
        return commentRepository.findByIdForUpdate(commentId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.COMMENT_NOT_FOUND));
    }

    private CommentResponse toResponse(Comment c, Long viewerId, boolean manager, long replyCount) {
        CommentStatus status = c.getStatus();

        // Manager thấy nội dung bình luận HIDDEN để quyết định khôi phục; DELETED luôn bị che.
        boolean showContent = status == CommentStatus.VISIBLE
                || (status == CommentStatus.HIDDEN && manager);
        // Danh tính chỉ lộ khi nội dung được hiển thị.
        boolean showIdentity = showContent;

        boolean owner = viewerId != null && Objects.equals(c.getAuthor().getId(), viewerId);
        boolean canDelete = status != CommentStatus.DELETED
                && (manager || (owner && status == CommentStatus.VISIBLE));

        return new CommentResponse(
                c.getId(),
                c.getMedia().getId(),
                c.getParentComment() == null ? null : c.getParentComment().getId(),
                showContent ? c.getContent() : null,
                status,
                showIdentity ? toUser(c.getAuthor()) : null,
                showIdentity && c.getReplyToUser() != null ? toUser(c.getReplyToUser()) : null,
                replyCount,
                canDelete,
                c.getCreatedAt()
        );
    }

    private CommentUserResponse toUser(User user) {
        return new CommentUserResponse(
                user.getId(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user)
        );
    }

    private AuditTargetSnapshot snapshot(Comment comment) {
        return new AuditTargetSnapshot("Bình luận #" + comment.getId(), null, comment.getStatus().name());
    }

    private Map<String, Object> statusChange(CommentStatus before, CommentStatus after) {
        Map<String, Object> change = new LinkedHashMap<>();
        change.put("status", Map.of("before", before.name(), "after", after.name()));
        return change;
    }

    private String reason(CommentModerationRequest request) {
        if (request == null || request.reason() == null) {
            return null;
        }
        String trimmed = request.reason().trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
