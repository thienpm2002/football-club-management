package com.thienpm.footballclub.match.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.event.enums.EventStatus;
import com.thienpm.footballclub.event.repository.EventRepository;
import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.match.dto.CancelMatchRequest;
import com.thienpm.footballclub.match.dto.CreateMatchRequest;
import com.thienpm.footballclub.match.dto.MatchFilterRequest;
import com.thienpm.footballclub.match.dto.MatchResponse;
import com.thienpm.footballclub.match.dto.UpdateMatchRequest;
import com.thienpm.footballclub.match.dto.UpdateMatchResultRequest;
import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.match.enums.MatchStatus;
import com.thienpm.footballclub.match.repository.MatchRepository;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MatchServiceTest {

    private static final Long MANAGER_ID = 1L;
    private static final Long EVENT_ID = 5L;
    private static final Long MATCH_ID = 20L;

    @Mock private MatchRepository matchRepository;
    @Mock private EventRepository eventRepository;
    @Mock private AuditRecordService auditRecordService;
    @Mock private FinanceAccessPolicy accessPolicy;
    @Mock private EntityManager entityManager;

    @InjectMocks
    private MatchService matchService;

    private User manager;

    @BeforeEach
    void setUp() {
        manager = new User();
        manager.setId(MANAGER_ID);
        manager.setDisplayName("Quản lý");
    }

    // ==================== Helpers ====================

    private void stubManager() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
    }

    /** Sự kiện bắt đầu cách đây 5 ngày, kết thúc sau 5 ngày. */
    private Event event(EventStatus status) {
        Event event = new Event();
        event.setId(EVENT_ID);
        event.setName("Giải mùa hè");
        event.setStatus(status);
        event.setStartAt(LocalDateTime.now().minusDays(5));
        event.setEndAt(LocalDateTime.now().plusDays(5));
        return event;
    }

    private Match match(Event event, MatchStatus status, LocalDateTime startAt) {
        Match match = new Match();
        match.setId(MATCH_ID);
        match.setEvent(event);
        match.setTeamAName("CLB Phú Mỹ");
        match.setTeamBName("Đối thủ");
        match.setStartAt(startAt);
        match.setStatus(status);
        return match;
    }

    private void stubEventLock(Event event) {
        when(eventRepository.findByIdForUpdate(EVENT_ID)).thenReturn(Optional.of(event));
    }

    /** Dựng đủ chuỗi khóa: tìm eventId -> khóa event -> đọc trận. */
    private void stubMatchLock(Match match) {
        when(matchRepository.findEventIdById(MATCH_ID)).thenReturn(Optional.of(EVENT_ID));
        stubEventLock(match.getEvent());
        when(matchRepository.findById(MATCH_ID)).thenReturn(Optional.of(match));
    }

    private void assertError(Runnable action, BusinessErrorCode code) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(code));
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> captureAuditChanges(AuditAction expectedAction) {
        ArgumentCaptor<Map<String, Object>> captor = ArgumentCaptor.forClass(Map.class);
        verify(auditRecordService).record(
                eq(manager), eq(expectedAction), eq(AuditTargetType.MATCH), eq(MATCH_ID),
                any(AuditTargetSnapshot.class), any(), captor.capture());
        return captor.getValue();
    }

    // ==================== getEventMatches / getMatch ====================

    @Test
    void getEventMatches_eventNotFound_throwsEventNotFound() {
        when(eventRepository.existsById(EVENT_ID)).thenReturn(false);

        assertError(() -> matchService.getEventMatches(EVENT_ID, new MatchFilterRequest()),
                BusinessErrorCode.EVENT_NOT_FOUND);

        verifyNoInteractions(matchRepository);
    }

    @Test
    void getEventMatches_invalidSortField_throwsInvalidSortField() {
        when(eventRepository.existsById(EVENT_ID)).thenReturn(true);
        MatchFilterRequest request = new MatchFilterRequest();
        request.setSortBy("teamAScore");

        assertError(() -> matchService.getEventMatches(EVENT_ID, request),
                BusinessErrorCode.INVALID_SORT_FIELD);
    }

    @Test
    void getEventMatches_returnsMappedPage() {
        when(eventRepository.existsById(EVENT_ID)).thenReturn(true);
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        when(matchRepository.findAll(
                ArgumentMatchers.<Specification<Match>>any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(match)));

        Page<MatchResponse> page = matchService.getEventMatches(EVENT_ID, new MatchFilterRequest());

        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().getFirst().id()).isEqualTo(MATCH_ID);
        assertThat(page.getContent().getFirst().eventId()).isEqualTo(EVENT_ID);
    }

    @Test
    void getMatch_notFound_throwsMatchNotFound() {
        when(matchRepository.findById(MATCH_ID)).thenReturn(Optional.empty());

        assertError(() -> matchService.getMatch(MATCH_ID), BusinessErrorCode.MATCH_NOT_FOUND);
    }

    @Test
    void getMatch_found_returnsResponse() {
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        when(matchRepository.findById(MATCH_ID)).thenReturn(Optional.of(match));

        MatchResponse response = matchService.getMatch(MATCH_ID);

        assertThat(response.teamAName()).isEqualTo("CLB Phú Mỹ");
        assertThat(response.status()).isEqualTo(MatchStatus.SCHEDULED);
    }

    // ==================== createMatch ====================

    @Test
    void createMatch_eventNotFound_throwsEventNotFound() {
        stubManager();
        when(eventRepository.findByIdForUpdate(EVENT_ID)).thenReturn(Optional.empty());

        assertError(() -> matchService.createMatch(MANAGER_ID, EVENT_ID,
                        new CreateMatchRequest("A", "B", LocalDateTime.now(), null)),
                BusinessErrorCode.EVENT_NOT_FOUND);
    }

    @Test
    void createMatch_eventCompletedOrCancelled_throwsClosedForMatches() {
        stubManager();
        stubEventLock(event(EventStatus.COMPLETED));

        assertError(() -> matchService.createMatch(MANAGER_ID, EVENT_ID,
                        new CreateMatchRequest("A", "B", LocalDateTime.now(), null)),
                BusinessErrorCode.EVENT_CLOSED_FOR_MATCHES);

        verify(matchRepository, never()).saveAndFlush(any());
    }

    @Test
    void createMatch_sameTeamIgnoringCaseAndSpaces_throwsTeamsMustDiffer() {
        stubManager();
        stubEventLock(event(EventStatus.ONGOING));

        assertError(() -> matchService.createMatch(MANAGER_ID, EVENT_ID,
                        new CreateMatchRequest("  Đội A ", "đội a", LocalDateTime.now(), null)),
                BusinessErrorCode.MATCH_TEAMS_MUST_DIFFER);
    }

    @Test
    void createMatch_startBeforeEventStart_throwsOutOfEvent() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        stubEventLock(event);

        assertError(() -> matchService.createMatch(MANAGER_ID, EVENT_ID,
                        new CreateMatchRequest("A", "B", event.getStartAt().minusMinutes(1), null)),
                BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);
    }

    @Test
    void createMatch_startAfterEventEnd_throwsOutOfEvent() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        stubEventLock(event);

        assertError(() -> matchService.createMatch(MANAGER_ID, EVENT_ID,
                        new CreateMatchRequest("A", "B", event.getEndAt().plusMinutes(1), null)),
                BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);
    }

    @Test
    void createMatch_eventWithoutEndAt_acceptsAnyLaterStart() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        event.setEndAt(null);
        stubEventLock(event);

        MatchResponse response = matchService.createMatch(MANAGER_ID, EVENT_ID,
                new CreateMatchRequest("A", "B", LocalDateTime.now().plusYears(1), null));

        assertThat(response.status()).isEqualTo(MatchStatus.SCHEDULED);
    }

    @Test
    void createMatch_futureStart_isScheduled_trimsTeamNames() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        stubEventLock(event);

        MatchResponse response = matchService.createMatch(MANAGER_ID, EVENT_ID,
                new CreateMatchRequest("  CLB Phú Mỹ ", " Đối thủ  ",
                        LocalDateTime.now().plusDays(1), "   "));

        ArgumentCaptor<Match> captor = ArgumentCaptor.forClass(Match.class);
        verify(matchRepository).saveAndFlush(captor.capture());
        Match saved = captor.getValue();

        assertThat(saved.getTeamAName()).isEqualTo("CLB Phú Mỹ");
        assertThat(saved.getTeamBName()).isEqualTo("Đối thủ");
        assertThat(saved.getLocation()).isNull();
        assertThat(saved.getStatus()).isEqualTo(MatchStatus.SCHEDULED);
        assertThat(saved.getEvent()).isSameAs(event);
        assertThat(response.status()).isEqualTo(MatchStatus.SCHEDULED);

        verify(entityManager).refresh(saved);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.MATCH_CREATED), eq(AuditTargetType.MATCH),
                any(), any(AuditTargetSnapshot.class), any(), any());
    }

    @Test
    void createMatch_pastStartWithinEvent_isOngoing() {
        stubManager();
        stubEventLock(event(EventStatus.ONGOING));

        MatchResponse response = matchService.createMatch(MANAGER_ID, EVENT_ID,
                new CreateMatchRequest("A", "B", LocalDateTime.now().minusHours(1), null));

        assertThat(response.status()).isEqualTo(MatchStatus.ONGOING);
    }

    // ==================== updateMatch ====================

    @Test
    void updateMatch_notFound_throwsMatchNotFound() {
        stubManager();
        when(matchRepository.findEventIdById(MATCH_ID)).thenReturn(Optional.empty());

        assertError(() -> matchService.updateMatch(MANAGER_ID, MATCH_ID,
                        new UpdateMatchRequest(null, null, null, "Sân B")),
                BusinessErrorCode.MATCH_NOT_FOUND);
    }

    @Test
    void updateMatch_eventClosed_throwsClosedForMatches() {
        stubManager();
        Match match = match(event(EventStatus.COMPLETED), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatch(MANAGER_ID, MATCH_ID,
                        new UpdateMatchRequest(null, null, null, "Sân B")),
                BusinessErrorCode.EVENT_CLOSED_FOR_MATCHES);
    }

    @Test
    void updateMatch_completedMatch_throwsNotEditable() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.COMPLETED, LocalDateTime.now().minusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatch(MANAGER_ID, MATCH_ID,
                        new UpdateMatchRequest(null, null, null, "Sân B")),
                BusinessErrorCode.MATCH_NOT_EDITABLE);
    }

    @Test
    void updateMatch_cancelledMatch_throwsNotEditable() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.CANCELLED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatch(MANAGER_ID, MATCH_ID,
                        new UpdateMatchRequest(null, null, null, "Sân B")),
                BusinessErrorCode.MATCH_NOT_EDITABLE);
    }

    @Test
    void updateMatch_renameToSameAsOpponent_throwsTeamsMustDiffer() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatch(MANAGER_ID, MATCH_ID,
                        new UpdateMatchRequest("ĐỐI THỦ", null, null, null)),
                BusinessErrorCode.MATCH_TEAMS_MUST_DIFFER);
    }

    @Test
    void updateMatch_startOutsideEvent_throwsOutOfEvent() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        Match match = match(event, MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatch(MANAGER_ID, MATCH_ID,
                        new UpdateMatchRequest(null, null, event.getEndAt().plusDays(1), null)),
                BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);

        verify(matchRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateMatch_noChanges_doesNotSaveOrAudit() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        matchService.updateMatch(MANAGER_ID, MATCH_ID,
                new UpdateMatchRequest("CLB Phú Mỹ", null, null, null));

        verify(matchRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void updateMatch_changeLocationOnly_keepsStatusAndAuditsChange() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        matchService.updateMatch(MANAGER_ID, MATCH_ID,
                new UpdateMatchRequest(null, null, null, "  Sân B  "));

        assertThat(match.getLocation()).isEqualTo("Sân B");
        assertThat(match.getStatus()).isEqualTo(MatchStatus.SCHEDULED);
        verify(matchRepository).saveAndFlush(match);
        verify(entityManager).refresh(match);
        assertThat(captureAuditChanges(AuditAction.MATCH_UPDATED)).containsOnlyKeys("location");
    }

    @Test
    void updateMatch_startMovedToPast_switchesStatusToOngoing() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        matchService.updateMatch(MANAGER_ID, MATCH_ID,
                new UpdateMatchRequest(null, null, LocalDateTime.now().minusHours(1), null));

        assertThat(match.getStatus()).isEqualTo(MatchStatus.ONGOING);
    }

    @Test
    void updateMatch_ongoingMatchMovedToFuture_switchesStatusToScheduled() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.ONGOING, LocalDateTime.now().minusHours(1));
        stubMatchLock(match);

        matchService.updateMatch(MANAGER_ID, MATCH_ID,
                new UpdateMatchRequest(null, null, LocalDateTime.now().plusDays(1), null));

        assertThat(match.getStatus()).isEqualTo(MatchStatus.SCHEDULED);
    }

    // ==================== updateMatchResult ====================

    @Test
    void updateMatchResult_eventCancelled_throwsResultNotUpdatable() {
        stubManager();
        Match match = match(event(EventStatus.CANCELLED), MatchStatus.ONGOING, LocalDateTime.now().minusHours(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatchResult(MANAGER_ID, MATCH_ID,
                        new UpdateMatchResultRequest(1, 0)),
                BusinessErrorCode.MATCH_RESULT_NOT_UPDATABLE);
    }

    @Test
    void updateMatchResult_matchCancelled_throwsResultNotUpdatable() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.CANCELLED, LocalDateTime.now().minusHours(1));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatchResult(MANAGER_ID, MATCH_ID,
                        new UpdateMatchResultRequest(1, 0)),
                BusinessErrorCode.MATCH_RESULT_NOT_UPDATABLE);
    }

    @Test
    void updateMatchResult_matchNotStartedYet_throwsResultNotUpdatable() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusHours(3));
        stubMatchLock(match);

        assertError(() -> matchService.updateMatchResult(MANAGER_ID, MATCH_ID,
                        new UpdateMatchResultRequest(1, 0)),
                BusinessErrorCode.MATCH_RESULT_NOT_UPDATABLE);

        verify(matchRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateMatchResult_startedMatch_completesWithScores() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.ONGOING, LocalDateTime.now().minusHours(2));
        stubMatchLock(match);

        MatchResponse response = matchService.updateMatchResult(MANAGER_ID, MATCH_ID,
                new UpdateMatchResultRequest(3, 2));

        assertThat(match.getStatus()).isEqualTo(MatchStatus.COMPLETED);
        assertThat(response.teamAScore()).isEqualTo(3);
        assertThat(response.teamBScore()).isEqualTo(2);
        verify(matchRepository).saveAndFlush(match);
        assertThat(captureAuditChanges(AuditAction.MATCH_RESULT_UPDATED))
                .containsOnlyKeys("teamAScore", "teamBScore", "status");
    }

    @Test
    void updateMatchResult_correctingCompletedMatch_isAllowed() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.COMPLETED, LocalDateTime.now().minusDays(1));
        match.setTeamAScore(1);
        match.setTeamBScore(1);
        stubMatchLock(match);

        matchService.updateMatchResult(MANAGER_ID, MATCH_ID, new UpdateMatchResultRequest(2, 1));

        assertThat(match.getTeamAScore()).isEqualTo(2);
        assertThat(captureAuditChanges(AuditAction.MATCH_RESULT_UPDATED))
                .containsOnlyKeys("teamAScore");
    }

    @Test
    void updateMatchResult_sameResult_isNoOp() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.COMPLETED, LocalDateTime.now().minusDays(1));
        match.setTeamAScore(2);
        match.setTeamBScore(1);
        stubMatchLock(match);

        matchService.updateMatchResult(MANAGER_ID, MATCH_ID, new UpdateMatchResultRequest(2, 1));

        verify(matchRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }

    // ==================== cancelMatch ====================

    @Test
    void cancelMatch_notFound_throwsMatchNotFound() {
        stubManager();
        when(matchRepository.findEventIdById(MATCH_ID)).thenReturn(Optional.empty());

        assertError(() -> matchService.cancelMatch(MANAGER_ID, MATCH_ID, null),
                BusinessErrorCode.MATCH_NOT_FOUND);
    }

    @Test
    void cancelMatch_completed_throwsNotCancellable() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.COMPLETED, LocalDateTime.now().minusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.cancelMatch(MANAGER_ID, MATCH_ID, null),
                BusinessErrorCode.MATCH_NOT_CANCELLABLE);

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void cancelMatch_alreadyCancelled_throwsNotCancellable() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.CANCELLED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        assertError(() -> matchService.cancelMatch(MANAGER_ID, MATCH_ID, null),
                BusinessErrorCode.MATCH_NOT_CANCELLABLE);
    }

    @Test
    void cancelMatch_scheduled_cancelsAndRecordsTrimmedReason() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(1));
        stubMatchLock(match);

        matchService.cancelMatch(MANAGER_ID, MATCH_ID, new CancelMatchRequest("  Đối thủ bỏ cuộc  "));

        assertThat(match.getStatus()).isEqualTo(MatchStatus.CANCELLED);

        ArgumentCaptor<String> reason = ArgumentCaptor.forClass(String.class);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.MATCH_CANCELLED), eq(AuditTargetType.MATCH),
                eq(MATCH_ID), any(AuditTargetSnapshot.class), reason.capture(), any());
        assertThat(reason.getValue()).isEqualTo("Đối thủ bỏ cuộc");
    }

    @Test
    void cancelMatch_ongoingWithNullRequest_isAllowed() {
        stubManager();
        Match match = match(event(EventStatus.ONGOING), MatchStatus.ONGOING, LocalDateTime.now().minusHours(1));
        stubMatchLock(match);

        matchService.cancelMatch(MANAGER_ID, MATCH_ID, null);

        assertThat(match.getStatus()).isEqualTo(MatchStatus.CANCELLED);
    }
}