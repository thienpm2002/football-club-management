package com.thienpm.footballclub.match.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.event.enums.EventStatus;
import com.thienpm.footballclub.event.repository.EventRepository;
import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.match.dto.*;
import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.match.enums.MatchStatus;
import com.thienpm.footballclub.match.repository.MatchRepository;
import com.thienpm.footballclub.match.specification.MatchSpecification;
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
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class MatchService {

    private static final Set<String> MATCH_SORT_FIELDS = Set.of(
            "id", "createdAt", "teamAName", "teamBName", "startAt", "status");

    private static final Set<MatchStatus> OPEN_STATUSES =
            Set.of(MatchStatus.SCHEDULED, MatchStatus.ONGOING);

    private static final Set<EventStatus> ACTIVE_EVENT_STATUSES =
            Set.of(EventStatus.UPCOMING, EventStatus.ONGOING);

    private final MatchRepository matchRepository;
    private final EventRepository eventRepository;
    private final AuditRecordService auditRecordService;
    private final FinanceAccessPolicy accessPolicy;
    private final EntityManager entityManager;

    // ==================== Public ====================

    @Transactional(readOnly = true)
    public Page<MatchResponse> getEventMatches(Long eventId, MatchFilterRequest request) {
        if (!eventRepository.existsById(eventId)) {
            throw new BusinessException(BusinessErrorCode.EVENT_NOT_FOUND);
        }

        Pageable pageable = PaginationHelper.toPageable(request, MATCH_SORT_FIELDS);

        return matchRepository
                .findAll(MatchSpecification.filter(eventId, request), pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatch(Long matchId) {
        return toResponse(matchRepository.findById(matchId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MATCH_NOT_FOUND)));
    }

    // ==================== Manager ====================

    @Transactional
    public MatchResponse createMatch(Long userId, Long eventId, CreateMatchRequest request) {
        User manager = accessPolicy.requireManager(userId);
        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.EVENT_NOT_FOUND));
        requireEventAcceptsMatchChanges(event);

        String teamA = request.teamAName().trim();
        String teamB = request.teamBName().trim();
        requireDifferentTeams(teamA, teamB);
        requireWithinEventTime(event, request.startAt());

        Match match = new Match();
        match.setEvent(event);
        match.setTeamAName(teamA);
        match.setTeamBName(teamB);
        match.setStartAt(request.startAt());
        match.setLocation(normalize(request.location()));
        match.setStatus(statusByTime(request.startAt()));

        matchRepository.saveAndFlush(match);
        entityManager.refresh(match);

        auditRecordService.record(manager, AuditAction.MATCH_CREATED, AuditTargetType.MATCH,
                match.getId(), snapshot(match), null,
                Map.of("eventId", event.getId(), "teamAName", teamA,
                        "teamBName", teamB, "startAt", match.getStartAt().toString()));

        log.info("[MATCH] Tạo trận đấu. matchId={}, eventId={}, managerId={}",
                match.getId(), eventId, userId);
        return toResponse(match);
    }

    @Transactional
    public MatchResponse updateMatch(Long userId, Long matchId, UpdateMatchRequest request) {
        User manager = accessPolicy.requireManager(userId);
        Match match = lockEventAndGetMatch(matchId);
        requireEventAcceptsMatchChanges(match.getEvent());

        if (!OPEN_STATUSES.contains(match.getStatus())) {
            throw new BusinessException(BusinessErrorCode.MATCH_NOT_EDITABLE);
        }

        String teamA = request.teamAName() != null
                ? request.teamAName().trim() : match.getTeamAName();
        String teamB = request.teamBName() != null
                ? request.teamBName().trim() : match.getTeamBName();
        LocalDateTime startAt = request.startAt() != null
                ? request.startAt() : match.getStartAt();
        String location = request.location() != null
                ? normalize(request.location()) : match.getLocation();

        requireDifferentTeams(teamA, teamB);
        boolean timeChanged = !startAt.equals(match.getStartAt());
        if (timeChanged) {
            requireWithinEventTime(match.getEvent(), startAt);
        }

        Map<String, Object> changes = new LinkedHashMap<>();
        addChange(changes, "teamAName", match.getTeamAName(), teamA);
        addChange(changes, "teamBName", match.getTeamBName(), teamB);
        addChange(changes, "startAt", match.getStartAt(), startAt);
        addChange(changes, "location", match.getLocation(), location);
        if (changes.isEmpty()) {
            return toResponse(match);
        }

        match.setTeamAName(teamA);
        match.setTeamBName(teamB);
        match.setStartAt(startAt);
        match.setLocation(location);
        if (timeChanged) {
            match.setStatus(statusByTime(startAt));
        }

        matchRepository.saveAndFlush(match);
        entityManager.refresh(match);

        auditRecordService.record(manager, AuditAction.MATCH_UPDATED, AuditTargetType.MATCH,
                match.getId(), snapshot(match), null, changes);
        log.info("[MATCH] Cập nhật trận đấu. matchId={}, managerId={}", matchId, userId);
        return toResponse(match);
    }

    @Transactional
    public MatchResponse updateMatchResult(Long userId, Long matchId,
                                           UpdateMatchResultRequest request) {
        User manager = accessPolicy.requireManager(userId);
        Match match = lockEventAndGetMatch(matchId);

        if (match.getEvent().getStatus() == EventStatus.CANCELLED
                || match.getStatus() == MatchStatus.CANCELLED
                || match.getStartAt().isAfter(LocalDateTime.now())) {
            throw new BusinessException(BusinessErrorCode.MATCH_RESULT_NOT_UPDATABLE);
        }

        Map<String, Object> changes = new LinkedHashMap<>();
        addChange(changes, "teamAScore", match.getTeamAScore(), request.teamAScore());
        addChange(changes, "teamBScore", match.getTeamBScore(), request.teamBScore());
        addChange(changes, "status", match.getStatus(), MatchStatus.COMPLETED);
        if (changes.isEmpty()) {
            return toResponse(match);
        }

        match.setTeamAScore(request.teamAScore());
        match.setTeamBScore(request.teamBScore());
        match.setStatus(MatchStatus.COMPLETED);

        matchRepository.saveAndFlush(match);
        entityManager.refresh(match);

        auditRecordService.record(manager, AuditAction.MATCH_RESULT_UPDATED,
                AuditTargetType.MATCH, match.getId(), snapshot(match), null, changes);
        log.info("[MATCH] Cập nhật tỷ số. matchId={}, managerId={}", matchId, userId);
        return toResponse(match);
    }

    @Transactional
    public void cancelMatch(Long userId, Long matchId, CancelMatchRequest request) {
        User manager = accessPolicy.requireManager(userId);
        Match match = lockEventAndGetMatch(matchId);

        MatchStatus oldStatus = match.getStatus();
        if (!OPEN_STATUSES.contains(oldStatus)) {
            throw new BusinessException(BusinessErrorCode.MATCH_NOT_CANCELLABLE);
        }
        match.setStatus(MatchStatus.CANCELLED);
        String reason = request == null ? null : normalize(request.reason());

        auditRecordService.record(manager, AuditAction.MATCH_CANCELLED, AuditTargetType.MATCH,
                match.getId(), snapshot(match), reason,
                Map.of("status", Map.of("before", oldStatus.name(),
                        "after", MatchStatus.CANCELLED.name())));
        log.warn("[MATCH] Hủy trận đấu. matchId={}, managerId={}, reason={}",
                matchId, userId, reason);
    }

    // ==================== Helpers ====================

    /** Khóa Event của trận trước, sau đó mới đọc trận để dữ liệu đọc ra là mới nhất. */
    private Match lockEventAndGetMatch(Long matchId) {
        Long eventId = matchRepository.findEventIdById(matchId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MATCH_NOT_FOUND));

        eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.EVENT_NOT_FOUND));

        return matchRepository.findById(matchId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.MATCH_NOT_FOUND));
    }

    private void requireEventAcceptsMatchChanges(Event event) {
        if (!ACTIVE_EVENT_STATUSES.contains(event.getStatus())) {
            throw new BusinessException(BusinessErrorCode.EVENT_CLOSED_FOR_MATCHES);
        }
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

    private MatchStatus statusByTime(LocalDateTime startAt) {
        return startAt.isAfter(LocalDateTime.now()) ? MatchStatus.SCHEDULED : MatchStatus.ONGOING;
    }

    private void requireWithinEventTime(Event event, LocalDateTime startAt) {
        if (startAt.isBefore(event.getStartAt())
                || (event.getEndAt() != null && startAt.isAfter(event.getEndAt()))) {
            throw new BusinessException(BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);
        }
    }

    private void requireDifferentTeams(String teamA, String teamB) {
        if (teamA.equalsIgnoreCase(teamB)) {
            throw new BusinessException(BusinessErrorCode.MATCH_TEAMS_MUST_DIFFER);
        }
    }

    private AuditTargetSnapshot snapshot(Match match) {
        return new AuditTargetSnapshot(
                match.getTeamAName() + " vs " + match.getTeamBName(),
                null, match.getStatus().name());
    }

    private MatchResponse toResponse(Match match) {
        return new MatchResponse(
                match.getId(),
                match.getEvent().getId(),
                match.getTeamAName(),
                match.getTeamBName(),
                match.getStartAt(),
                match.getLocation(),
                match.getTeamAScore(),
                match.getTeamBScore(),
                match.getStatus(),
                match.getCreatedAt(),
                match.getUpdatedAt());
    }
}
