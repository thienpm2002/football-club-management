package com.thienpm.footballclub.event.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.event.dto.*;
import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.event.enums.EventStatus;
import com.thienpm.footballclub.event.repository.EventRepository;
import com.thienpm.footballclub.event.specification.EventSpecification;
import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.match.enums.MatchStatus;
import com.thienpm.footballclub.match.repository.MatchRepository;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.repository.MediaRepository;
import com.thienpm.footballclub.media.support.MediaCoverResolver;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class EventService {

    private static final Set<String> EVENT_SORT_FIELDS = Set.of(
            "id", "createdAt", "name", "startAt", "endAt", "status"
    );

    private static final Set<EventStatus> ACTIVE_STATUSES =
            Set.of(EventStatus.UPCOMING, EventStatus.ONGOING);

    private final EventRepository eventRepository;
    private final MatchRepository matchRepository;
    private final MediaRepository mediaRepository;

    private final AuditRecordService auditRecordService;

    private final MediaCoverResolver mediaCoverResolver;
    private final FinanceAccessPolicy accessPolicy;
    private final EntityManager entityManager;

    // ==================== Public ====================

    @Transactional(readOnly = true)
    public Page<EventResponse> getEvents(EventFilterRequest request) {
        Pageable pageable = PaginationHelper.toPageable(request, EVENT_SORT_FIELDS);

        Page<Event> events = eventRepository.findAll(EventSpecification.filter(request), pageable);

        Map<Long, String> covers = mediaCoverResolver.eventCoverUrls(events.getContent());

        return events.map(event -> toResponse(event, covers.get(event.getId())));
    }

    @Transactional(readOnly = true)
    public EventResponse getEvent(Long eventId) {
        return toResponse(findEvent(eventId));
    }

    // ==================== Manager ====================

    @Transactional
    public EventResponse createEvent(Long userId, CreateEventRequest request) {
        User manager = accessPolicy.requireManager(userId);

        validateTimeRange(request.startAt(), request.endAt());

        Event event = new Event();
        event.setCreatedBy(manager);
        event.setName(request.name().trim());
        event.setDescription(normalize(request.description()));
        event.setLocation(normalize(request.location()));
        event.setStartAt(request.startAt());
        event.setEndAt(request.endAt());
        event.setStatus(statusByTime(request.startAt()));

        // saveAndFlush để nạp createdAt/updatedAt do database sinh ra
        eventRepository.saveAndFlush(event);
        entityManager.refresh(event);

        auditRecordService.record(
                manager,
                AuditAction.EVENT_CREATED,
                AuditTargetType.EVENT,
                event.getId(),
                snapshot(event),
                null,
                Map.of(
                        "name", event.getName(),
                        "startAt", event.getStartAt().toString()
                )
        );

        log.info("[EVENT] Tạo sự kiện. eventId={}, managerId={}", event.getId(), userId);

        return toResponse(event);
    }

    @Transactional
    public EventResponse updateEvent(Long userId, Long eventId, UpdateEventRequest request) {
        User manager = accessPolicy.requireManager(userId);

        Event event = findEventForUpdate(eventId);

        if (!ACTIVE_STATUSES.contains(event.getStatus())) {
            throw new BusinessException(BusinessErrorCode.EVENT_NOT_EDITABLE);
        }

        String newName = request.name() != null ? request.name().trim() : event.getName();
        String newDescription = request.description() != null
                ? normalize(request.description()) : event.getDescription();
        String newLocation = request.location() != null
                ? normalize(request.location()) : event.getLocation();
        LocalDateTime newStartAt = request.startAt() != null ? request.startAt() : event.getStartAt();
        LocalDateTime newEndAt = Boolean.TRUE.equals(request.clearEndAt())
                ? null
                : request.endAt() != null ? request.endAt() : event.getEndAt();

        validateTimeRange(newStartAt, newEndAt);

        boolean startChanged = !newStartAt.equals(event.getStartAt());
        if (startChanged || !Objects.equals(newEndAt, event.getEndAt())) {
            boolean outside = matchRepository
                    .findAllByEvent_IdAndStatusNot(eventId, MatchStatus.CANCELLED)
                    .stream()
                    .anyMatch(m -> m.getStartAt().isBefore(newStartAt)
                            || (newEndAt != null && m.getStartAt().isAfter(newEndAt)));
            if (outside) {
                throw new BusinessException(BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);
            }
        }

        Map<String, Object> changes = new LinkedHashMap<>();
        addChange(changes, "name", event.getName(), newName);
        addChange(changes, "description", event.getDescription(), newDescription);
        addChange(changes, "location", event.getLocation(), newLocation);
        addChange(changes, "startAt", event.getStartAt(), newStartAt);
        addChange(changes, "endAt", event.getEndAt(), newEndAt);

        if (changes.isEmpty()) {
            return toResponse(event);
        }

        event.setName(newName);
        event.setDescription(newDescription);
        event.setLocation(newLocation);
        event.setStartAt(newStartAt);
        event.setEndAt(newEndAt);

        if (startChanged) {
            event.setStatus(statusByTime(newStartAt));
        }

        eventRepository.saveAndFlush(event);
        entityManager.refresh(event);

        auditRecordService.record(
                manager,
                AuditAction.EVENT_UPDATED,
                AuditTargetType.EVENT,
                event.getId(),
                snapshot(event),
                null,
                changes
        );

        log.info("[EVENT] Cập nhật sự kiện. eventId={}, managerId={}, changedFields={}",
                event.getId(), userId, changes.keySet());

        return toResponse(event);
    }

    /**
     * Hủy sự kiện: đồng thời hủy mọi trận SCHEDULED của sự kiện đó.
     */
    @Transactional
    public void cancelEvent(Long userId, Long eventId, CancelEventRequest request) {
        User manager = accessPolicy.requireManager(userId);

        Event event = findEventForUpdate(eventId);

        if (!ACTIVE_STATUSES.contains(event.getStatus())) {
            throw new BusinessException(BusinessErrorCode.EVENT_NOT_CANCELLABLE);
        }

        EventStatus oldStatus = event.getStatus();
        event.setStatus(EventStatus.CANCELLED);

        List<Match> openMatches =
                matchRepository.findAllByEvent_IdAndStatusIn(eventId, OPEN_MATCH_STATUSES);
        openMatches.forEach(match -> match.setStatus(MatchStatus.CANCELLED));

        String reason = request == null ? null : normalize(request.reason());

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("status", Map.of(
                "before", oldStatus.name(),
                "after", EventStatus.CANCELLED.name()
        ));
        summary.put("cancelledMatchIds",
                openMatches.stream().map(Match::getId).toList());

        auditRecordService.record(
                manager,
                AuditAction.EVENT_CANCELLED,
                AuditTargetType.EVENT,
                event.getId(),
                snapshot(event),
                reason,
                summary
        );

        log.warn("[EVENT] Hủy sự kiện. eventId={}, managerId={}, cancelledMatches={}, reason={}",
                event.getId(), userId, openMatches.size(), reason);
    }

    /**
     * Hoàn thành sự kiện: chỉ khi không còn trận nào đang SCHEDULED.
     */
    @Transactional
    public void completeEvent(Long userId, Long eventId) {
        User manager = accessPolicy.requireManager(userId);

        Event event = findEventForUpdate(eventId);

        if (event.getStatus() != EventStatus.ONGOING) {
            throw new BusinessException(BusinessErrorCode.EVENT_NOT_COMPLETABLE);
        }
        if (matchRepository.existsByEvent_IdAndStatusIn(eventId, OPEN_MATCH_STATUSES)) {
            throw new BusinessException(BusinessErrorCode.EVENT_HAS_SCHEDULED_MATCHES);
        }

        EventStatus oldStatus = event.getStatus();
        event.setStatus(EventStatus.COMPLETED);

        auditRecordService.record(
                manager,
                AuditAction.EVENT_COMPLETED,
                AuditTargetType.EVENT,
                event.getId(),
                snapshot(event),
                null,
                Map.of("status", Map.of(
                        "before", oldStatus.name(),
                        "after", EventStatus.COMPLETED.name()
                ))
        );

        log.info("[EVENT] Hoàn thành sự kiện. eventId={}, managerId={}", event.getId(), userId);
    }

    @Transactional
    public EventResponse setCover(Long userId, Long eventId, Long mediaId) {
        User manager = accessPolicy.requireManager(userId);

        Event event = findEventForUpdate(eventId);

        Media media = mediaRepository.findById(mediaId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MEDIA_NOT_FOUND));

        boolean belongsToEvent = media.getEvent() != null
                && eventId.equals(media.getEvent().getId());

        if (!belongsToEvent || !MediaCoverResolver.isEligibleCover(media)) {
            throw new BusinessException(BusinessErrorCode.EVENT_COVER_INVALID);
        }

        return changeCover(manager, event, mediaId);
    }

    @Transactional
    public EventResponse clearCover(Long userId, Long eventId) {
        User manager = accessPolicy.requireManager(userId);

        Event event = findEventForUpdate(eventId);

        return changeCover(manager, event, null);
    }

    // ==================== Helpers ====================

    private Event findEvent(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.EVENT_NOT_FOUND));
    }

    private Event findEventForUpdate(Long eventId) {
        return eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.EVENT_NOT_FOUND));
    }

    private EventResponse changeCover(User manager, Event event, Long newMediaId) {
        Long oldMediaId = event.getCoverMediaId();

        if (Objects.equals(oldMediaId, newMediaId)) {
            return toResponse(event);
        }

        Map<String, Object> changes = new LinkedHashMap<>();
        addChange(changes, "coverMediaId", oldMediaId, newMediaId);

        event.setCoverMediaId(newMediaId);

        eventRepository.saveAndFlush(event);
        entityManager.refresh(event);

        auditRecordService.record(
                manager,
                AuditAction.EVENT_UPDATED,
                AuditTargetType.EVENT,
                event.getId(),
                snapshot(event),
                null,
                changes
        );

        log.info("[EVENT] Đổi ảnh bìa. eventId={}, managerId={}, coverMediaId={}",
                event.getId(), manager.getId(), newMediaId);

        return toResponse(event);
    }

    private void validateTimeRange(LocalDateTime startAt, LocalDateTime endAt) {
        if (endAt != null && endAt.isBefore(startAt)) {
            throw new BusinessException(BusinessErrorCode.INVALID_END_AT);
        }
    }

    private static final Set<MatchStatus> OPEN_MATCH_STATUSES =
            Set.of(MatchStatus.SCHEDULED, MatchStatus.ONGOING);

    private EventStatus statusByTime(LocalDateTime startAt) {
        return startAt.isAfter(LocalDateTime.now()) ? EventStatus.UPCOMING : EventStatus.ONGOING;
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

    private AuditTargetSnapshot snapshot(Event event) {
        return new AuditTargetSnapshot(event.getName(), null, event.getStatus().name());
    }

    private EventResponse toResponse(Event event) {
        return toResponse(event, mediaCoverResolver.eventCoverUrl(event));
    }

    private EventResponse toResponse(Event event, String coverImageUrl) {
        return new EventResponse(
                event.getId(),
                event.getName(),
                event.getDescription(),
                event.getLocation(),
                event.getStartAt(),
                event.getEndAt(),
                event.getStatus(),
                event.getCoverMediaId(),
                coverImageUrl,
                event.getCreatedAt(),
                event.getUpdatedAt()
        );
    }
}
