package com.thienpm.footballclub.event.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.event.dto.CancelEventRequest;
import com.thienpm.footballclub.event.dto.CreateEventRequest;
import com.thienpm.footballclub.event.dto.EventFilterRequest;
import com.thienpm.footballclub.event.dto.EventResponse;
import com.thienpm.footballclub.event.dto.UpdateEventRequest;
import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.event.enums.EventStatus;
import com.thienpm.footballclub.event.repository.EventRepository;
import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.match.enums.MatchStatus;
import com.thienpm.footballclub.match.repository.MatchRepository;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.media.repository.MediaRepository;
import com.thienpm.footballclub.media.support.MediaCoverResolver;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageVisibility;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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
class EventServiceTest {

    private static final Long MANAGER_ID = 1L;
    private static final Long EVENT_ID = 5L;

    @Mock private EventRepository eventRepository;
    @Mock private MatchRepository matchRepository;
    @Mock private MediaRepository mediaRepository;
    @Mock private AuditRecordService auditRecordService;
    @Mock private MediaCoverResolver mediaCoverResolver;
    @Mock private FinanceAccessPolicy accessPolicy;
    @Mock private EntityManager entityManager;

    @InjectMocks
    private EventService eventService;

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

    private Event event(EventStatus status) {
        Event event = new Event();
        event.setId(EVENT_ID);
        event.setName("Giải mùa hè");
        event.setStatus(status);
        event.setStartAt(LocalDateTime.now().plusDays(10));
        event.setEndAt(LocalDateTime.now().plusDays(20));
        return event;
    }

    private void stubLockedEvent(Event event) {
        when(eventRepository.findByIdForUpdate(EVENT_ID)).thenReturn(Optional.of(event));
    }

    private Match match(Long id, MatchStatus status, LocalDateTime startAt) {
        Match match = new Match();
        match.setId(id);
        match.setStatus(status);
        match.setStartAt(startAt);
        return match;
    }

    private Media coverMedia(Long id, Event event) {
        Media media = new Media();
        media.setId(id);
        media.setEvent(event);
        media.setMediaType(MediaKind.IMAGE);
        media.setVisibility(StorageVisibility.PUBLIC);
        media.setModerationStatus(ModerationStatus.VISIBLE);
        media.setUploadStatus(UploadStatus.READY);
        return media;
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
                eq(manager), eq(expectedAction), eq(AuditTargetType.EVENT), eq(EVENT_ID),
                any(AuditTargetSnapshot.class), any(), captor.capture());
        return captor.getValue();
    }

    // ==================== getEvents ====================

    @Test
    void getEvents_invalidSortField_throwsInvalidSortField() {
        EventFilterRequest request = new EventFilterRequest();
        request.setSortBy("passwordHash");

        assertError(() -> eventService.getEvents(request), BusinessErrorCode.INVALID_SORT_FIELD);

        verifyNoInteractions(eventRepository);
    }

    // ==================== getEvent ====================

    @Test
    void getEvent_notFound_throwsEventNotFound() {
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.empty());

        assertError(() -> eventService.getEvent(EVENT_ID), BusinessErrorCode.EVENT_NOT_FOUND);
    }

    @Test
    void getEvent_found_returnsResponseWithCoverUrl() {
        Event event = event(EventStatus.UPCOMING);
        event.setCoverMediaId(9L);
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(event));
        when(mediaCoverResolver.eventCoverUrl(event)).thenReturn("https://cdn/cover.jpg");

        EventResponse response = eventService.getEvent(EVENT_ID);

        assertThat(response.id()).isEqualTo(EVENT_ID);
        assertThat(response.coverMediaId()).isEqualTo(9L);
        assertThat(response.coverImageUrl()).isEqualTo("https://cdn/cover.jpg");
    }

    // ==================== createEvent ====================

    @Test
    void createEvent_notManager_throwsAndSavesNothing() {
        when(accessPolicy.requireManager(MANAGER_ID))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertError(() -> eventService.createEvent(MANAGER_ID,
                        new CreateEventRequest("A", null, null, LocalDateTime.now().plusDays(1), null)),
                BusinessErrorCode.FORBIDDEN);

        verifyNoInteractions(eventRepository, auditRecordService);
    }

    @Test
    void createEvent_endBeforeStart_throwsInvalidEndAt() {
        stubManager();
        LocalDateTime start = LocalDateTime.now().plusDays(2);

        assertError(() -> eventService.createEvent(MANAGER_ID,
                        new CreateEventRequest("A", null, null, start, start.minusHours(1))),
                BusinessErrorCode.INVALID_END_AT);

        verifyNoInteractions(eventRepository, auditRecordService);
    }

    @Test
    void createEvent_futureStart_isUpcoming_trimsAndNormalizesText() {
        stubManager();
        LocalDateTime start = LocalDateTime.now().plusDays(3);

        EventResponse response = eventService.createEvent(MANAGER_ID,
                new CreateEventRequest("  Giải mùa hè  ", "   ", "  Sân A  ", start, null));

        ArgumentCaptor<Event> captor = ArgumentCaptor.forClass(Event.class);
        verify(eventRepository).saveAndFlush(captor.capture());
        Event saved = captor.getValue();

        assertThat(saved.getName()).isEqualTo("Giải mùa hè");
        assertThat(saved.getDescription()).isNull();
        assertThat(saved.getLocation()).isEqualTo("Sân A");
        assertThat(saved.getStatus()).isEqualTo(EventStatus.UPCOMING);
        assertThat(saved.getCreatedBy()).isSameAs(manager);
        assertThat(response.status()).isEqualTo(EventStatus.UPCOMING);

        verify(entityManager).refresh(saved);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EVENT_CREATED), eq(AuditTargetType.EVENT),
                any(), any(AuditTargetSnapshot.class), any(), any());
    }

    @Test
    void createEvent_pastStart_isOngoing() {
        stubManager();

        EventResponse response = eventService.createEvent(MANAGER_ID,
                new CreateEventRequest("A", null, null, LocalDateTime.now().minusHours(2), null));

        assertThat(response.status()).isEqualTo(EventStatus.ONGOING);
    }

    // ==================== updateEvent ====================

    @Test
    void updateEvent_notFound_throwsEventNotFound() {
        stubManager();
        when(eventRepository.findByIdForUpdate(EVENT_ID)).thenReturn(Optional.empty());

        assertError(() -> eventService.updateEvent(MANAGER_ID, EVENT_ID,
                        new UpdateEventRequest("B", null, null, null, null, null)),
                BusinessErrorCode.EVENT_NOT_FOUND);
    }

    @Test
    void updateEvent_completedOrCancelled_throwsNotEditable() {
        stubManager();
        stubLockedEvent(event(EventStatus.COMPLETED));

        assertError(() -> eventService.updateEvent(MANAGER_ID, EVENT_ID,
                        new UpdateEventRequest("B", null, null, null, null, null)),
                BusinessErrorCode.EVENT_NOT_EDITABLE);

        verify(eventRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateEvent_endBeforeStart_throwsInvalidEndAt() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);

        assertError(() -> eventService.updateEvent(MANAGER_ID, EVENT_ID,
                        new UpdateEventRequest(null, null, null, null,
                                event.getStartAt().minusDays(1), null)),
                BusinessErrorCode.INVALID_END_AT);
    }

    @Test
    void updateEvent_moveStartAfterExistingMatch_throwsMatchTimeOutOfEvent() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);
        // Trận bắt đầu trước thời điểm bắt đầu mới của sự kiện.
        Match match = match(1L, MatchStatus.SCHEDULED, event.getStartAt().plusDays(1));
        when(matchRepository.findAllByEvent_IdAndStatusNot(EVENT_ID, MatchStatus.CANCELLED))
                .thenReturn(List.of(match));

        assertError(() -> eventService.updateEvent(MANAGER_ID, EVENT_ID,
                        new UpdateEventRequest(null, null, null,
                                event.getStartAt().plusDays(3), null, null)),
                BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);

        verify(eventRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateEvent_shrinkEndBeforeExistingMatch_throwsMatchTimeOutOfEvent() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);
        Match match = match(1L, MatchStatus.SCHEDULED, event.getStartAt().plusDays(8));
        when(matchRepository.findAllByEvent_IdAndStatusNot(EVENT_ID, MatchStatus.CANCELLED))
                .thenReturn(List.of(match));

        assertError(() -> eventService.updateEvent(MANAGER_ID, EVENT_ID,
                        new UpdateEventRequest(null, null, null, null,
                                event.getStartAt().plusDays(2), null)),
                BusinessErrorCode.MATCH_TIME_OUT_OF_EVENT);
    }

    @Test
    void updateEvent_noChanges_doesNotSaveOrAudit() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);

        eventService.updateEvent(MANAGER_ID, EVENT_ID,
                new UpdateEventRequest(event.getName(), null, null, null, null, null));

        verify(eventRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void updateEvent_changeName_savesAndAuditsOnlyChangedFields() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);

        eventService.updateEvent(MANAGER_ID, EVENT_ID,
                new UpdateEventRequest("  Giải mới  ", null, null, null, null, null));

        assertThat(event.getName()).isEqualTo("Giải mới");
        verify(eventRepository).saveAndFlush(event);
        verify(entityManager).refresh(event);

        Map<String, Object> changes = captureAuditChanges(AuditAction.EVENT_UPDATED);
        assertThat(changes).containsOnlyKeys("name");
    }

    @Test
    void updateEvent_startMovedToPast_switchesStatusToOngoing() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);
        when(matchRepository.findAllByEvent_IdAndStatusNot(EVENT_ID, MatchStatus.CANCELLED))
                .thenReturn(List.of());

        eventService.updateEvent(MANAGER_ID, EVENT_ID,
                new UpdateEventRequest(null, null, null, LocalDateTime.now().minusHours(1), null, null));

        assertThat(event.getStatus()).isEqualTo(EventStatus.ONGOING);
    }

    @Test
    void updateEvent_clearEndAt_setsEndAtNull() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);
        when(matchRepository.findAllByEvent_IdAndStatusNot(EVENT_ID, MatchStatus.CANCELLED))
                .thenReturn(List.of());

        eventService.updateEvent(MANAGER_ID, EVENT_ID,
                new UpdateEventRequest(null, null, null, null, null, true));

        assertThat(event.getEndAt()).isNull();
        assertThat(captureAuditChanges(AuditAction.EVENT_UPDATED)).containsOnlyKeys("endAt");
    }

    @Test
    void updateEvent_emptyDescription_clearsDescription() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        event.setDescription("Mô tả cũ");
        stubLockedEvent(event);

        eventService.updateEvent(MANAGER_ID, EVENT_ID,
                new UpdateEventRequest(null, "   ", null, null, null, null));

        assertThat(event.getDescription()).isNull();
    }

    // ==================== cancelEvent ====================

    @Test
    void cancelEvent_completed_throwsNotCancellable() {
        stubManager();
        stubLockedEvent(event(EventStatus.COMPLETED));

        assertError(() -> eventService.cancelEvent(MANAGER_ID, EVENT_ID, null),
                BusinessErrorCode.EVENT_NOT_CANCELLABLE);

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void cancelEvent_cancelsOpenMatchesAndRecordsReason() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);
        Match scheduled = match(1L, MatchStatus.SCHEDULED, LocalDateTime.now().plusDays(11));
        Match ongoing = match(2L, MatchStatus.ONGOING, LocalDateTime.now().minusHours(1));
        when(matchRepository.findAllByEvent_IdAndStatusIn(eq(EVENT_ID), any()))
                .thenReturn(List.of(scheduled, ongoing));

        eventService.cancelEvent(MANAGER_ID, EVENT_ID, new CancelEventRequest("  Trời mưa  "));

        assertThat(event.getStatus()).isEqualTo(EventStatus.CANCELLED);
        assertThat(scheduled.getStatus()).isEqualTo(MatchStatus.CANCELLED);
        assertThat(ongoing.getStatus()).isEqualTo(MatchStatus.CANCELLED);

        ArgumentCaptor<String> reason = ArgumentCaptor.forClass(String.class);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, Object>> summary = ArgumentCaptor.forClass(Map.class);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EVENT_CANCELLED), eq(AuditTargetType.EVENT),
                eq(EVENT_ID), any(AuditTargetSnapshot.class), reason.capture(), summary.capture());

        assertThat(reason.getValue()).isEqualTo("Trời mưa");
        assertThat(summary.getValue()).containsEntry("cancelledMatchIds", List.of(1L, 2L));
    }

    @Test
    void cancelEvent_nullRequest_isAllowed() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        stubLockedEvent(event);
        when(matchRepository.findAllByEvent_IdAndStatusIn(eq(EVENT_ID), any()))
                .thenReturn(List.of());

        eventService.cancelEvent(MANAGER_ID, EVENT_ID, null);

        assertThat(event.getStatus()).isEqualTo(EventStatus.CANCELLED);
    }

    // ==================== completeEvent ====================

    @Test
    void completeEvent_notOngoing_throwsNotCompletable() {
        stubManager();
        stubLockedEvent(event(EventStatus.UPCOMING));

        assertError(() -> eventService.completeEvent(MANAGER_ID, EVENT_ID),
                BusinessErrorCode.EVENT_NOT_COMPLETABLE);
    }

    @Test
    void completeEvent_stillHasOpenMatches_throwsHasScheduledMatches() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        stubLockedEvent(event);
        when(matchRepository.existsByEvent_IdAndStatusIn(eq(EVENT_ID), any())).thenReturn(true);

        assertError(() -> eventService.completeEvent(MANAGER_ID, EVENT_ID),
                BusinessErrorCode.EVENT_HAS_SCHEDULED_MATCHES);

        assertThat(event.getStatus()).isEqualTo(EventStatus.ONGOING);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void completeEvent_noOpenMatches_completesAndAudits() {
        stubManager();
        Event event = event(EventStatus.ONGOING);
        stubLockedEvent(event);
        when(matchRepository.existsByEvent_IdAndStatusIn(eq(EVENT_ID), any())).thenReturn(false);

        eventService.completeEvent(MANAGER_ID, EVENT_ID);

        assertThat(event.getStatus()).isEqualTo(EventStatus.COMPLETED);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EVENT_COMPLETED), eq(AuditTargetType.EVENT),
                eq(EVENT_ID), any(AuditTargetSnapshot.class), any(), any());
    }

    // ==================== setCover ====================

    @Test
    void setCover_mediaNotFound_throwsMediaNotFound() {
        stubManager();
        stubLockedEvent(event(EventStatus.UPCOMING));
        when(mediaRepository.findById(9L)).thenReturn(Optional.empty());

        assertError(() -> eventService.setCover(MANAGER_ID, EVENT_ID, 9L),
                BusinessErrorCode.MEDIA_NOT_FOUND);
    }

    @Test
    void setCover_mediaWithoutEvent_throwsCoverInvalid() {
        stubManager();
        stubLockedEvent(event(EventStatus.UPCOMING));
        Media media = coverMedia(9L, null);
        when(mediaRepository.findById(9L)).thenReturn(Optional.of(media));

        assertError(() -> eventService.setCover(MANAGER_ID, EVENT_ID, 9L),
                BusinessErrorCode.EVENT_COVER_INVALID);
    }

    @Test
    void setCover_mediaOfAnotherEvent_throwsCoverInvalid() {
        stubManager();
        stubLockedEvent(event(EventStatus.UPCOMING));
        Event other = event(EventStatus.UPCOMING);
        other.setId(99L);
        when(mediaRepository.findById(9L)).thenReturn(Optional.of(coverMedia(9L, other)));

        assertError(() -> eventService.setCover(MANAGER_ID, EVENT_ID, 9L),
                BusinessErrorCode.EVENT_COVER_INVALID);
    }

    @Test
    void setCover_ineligibleMedia_throwsCoverInvalid() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);

        Media video = coverMedia(9L, event);
        video.setMediaType(MediaKind.VIDEO);
        when(mediaRepository.findById(9L)).thenReturn(Optional.of(video));

        assertError(() -> eventService.setCover(MANAGER_ID, EVENT_ID, 9L),
                BusinessErrorCode.EVENT_COVER_INVALID);
        verify(eventRepository, never()).saveAndFlush(any());
    }

    @Test
    void setCover_hiddenImage_throwsCoverInvalid() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);

        Media hidden = coverMedia(9L, event);
        hidden.setModerationStatus(ModerationStatus.HIDDEN);
        when(mediaRepository.findById(9L)).thenReturn(Optional.of(hidden));

        assertError(() -> eventService.setCover(MANAGER_ID, EVENT_ID, 9L),
                BusinessErrorCode.EVENT_COVER_INVALID);
    }

    @Test
    void setCover_validImage_savesAndAudits() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        stubLockedEvent(event);
        when(mediaRepository.findById(9L)).thenReturn(Optional.of(coverMedia(9L, event)));

        EventResponse response = eventService.setCover(MANAGER_ID, EVENT_ID, 9L);

        assertThat(event.getCoverMediaId()).isEqualTo(9L);
        assertThat(response.coverMediaId()).isEqualTo(9L);
        verify(eventRepository).saveAndFlush(event);
        assertThat(captureAuditChanges(AuditAction.EVENT_UPDATED)).containsOnlyKeys("coverMediaId");
    }

    @Test
    void setCover_sameCoverAgain_isNoOp() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        event.setCoverMediaId(9L);
        stubLockedEvent(event);
        when(mediaRepository.findById(9L)).thenReturn(Optional.of(coverMedia(9L, event)));

        eventService.setCover(MANAGER_ID, EVENT_ID, 9L);

        verify(eventRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }

    // ==================== clearCover ====================

    @Test
    void clearCover_existingCover_clearsAndAudits() {
        stubManager();
        Event event = event(EventStatus.UPCOMING);
        event.setCoverMediaId(9L);
        stubLockedEvent(event);

        eventService.clearCover(MANAGER_ID, EVENT_ID);

        assertThat(event.getCoverMediaId()).isNull();
        verify(eventRepository).saveAndFlush(event);
        assertThat(captureAuditChanges(AuditAction.EVENT_UPDATED)).containsOnlyKeys("coverMediaId");
    }

    @Test
    void clearCover_noCover_isNoOp() {
        stubManager();
        stubLockedEvent(event(EventStatus.UPCOMING));

        eventService.clearCover(MANAGER_ID, EVENT_ID);

        verify(eventRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }
}
