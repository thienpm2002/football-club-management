package com.thienpm.footballclub.audit.service;

import com.thienpm.footballclub.audit.dto.*;
import com.thienpm.footballclub.audit.entity.AuditRecord;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.repository.AuditRecordRepository;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.entity.MembershipRequest;
import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.membership.repository.MembershipRequestRepository;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuditRecordServiceTest {

    @Mock
    private AuditRecordRepository auditRecordRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private MembershipRepository membershipRepository;

    @Mock
    private MembershipRequestRepository membershipRequestRepository;

    @InjectMocks
    private AuditRecordService auditRecordService;

    private User actor;
    private User target;

    @BeforeEach
    void setUp() {
        actor = createUser(1L, "Admin", "admin@example.com");
        target = createUser(2L, "Target User", "target@example.com");
    }

    // --------------------------------------------------
    // record()
    // --------------------------------------------------

    @Test
    void record_shouldSaveAuditRecordWithCorrectData() {
        Map<String, Object> changeSummary = Map.of(
                "oldRole", "USER",
                "newRole", "ADMIN"
        );

        auditRecordService.record(
                actor,
                AuditAction.USER_ROLE_CHANGED,
                AuditTargetType.USER,
                2L,
                "Role update",
                changeSummary
        );

        ArgumentCaptor<AuditRecord> captor =
                ArgumentCaptor.forClass(AuditRecord.class);

        verify(auditRecordRepository).save(captor.capture());

        AuditRecord saved = captor.getValue();

        assertEquals(actor, saved.getActor());
        assertEquals(AuditAction.USER_ROLE_CHANGED, saved.getAction());
        assertEquals(AuditTargetType.USER, saved.getTargetType());
        assertEquals(2L, saved.getTargetId());
        assertEquals("Role update", saved.getReason());
        assertEquals(changeSummary, saved.getChangeSummary());
    }

    // --------------------------------------------------
    // getAuditRecords()
    // --------------------------------------------------

    @Test
    void getAuditRecords_shouldReturnActorAndUserTarget() {
        AuditRecord record = createAuditRecord(
                10L,
                actor,
                AuditTargetType.USER,
                2L
        );

        Page<AuditRecord> auditPage = new PageImpl<>(
                List.of(record),
                PageRequest.of(0, 10),
                1
        );

        when(auditRecordRepository.findAllWithFilters(
                nullable(String.class),
                nullable(AuditAction.class),
                nullable(AuditTargetType.class),
                nullable(Long.class),
                eq(AuditTargetType.USER),
                eq(AuditTargetType.MEMBERSHIP),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                nullable(LocalDateTime.class),
                nullable(LocalDateTime.class),
                any(Pageable.class)
        )).thenReturn(auditPage);

        when(userRepository.findAllById(anySet()))
                .thenReturn(List.of(target));

        AuditRecordPaginationRequest request =
                new AuditRecordPaginationRequest();

        Page<AuditRecordResponse> result =
                auditRecordService.getAuditRecords(request);

        assertEquals(1, result.getTotalElements());

        AuditRecordResponse response = result.getContent().getFirst();

        assertEquals(10L, response.id());
        assertEquals(AuditAction.USER_ROLE_CHANGED, response.action());
        assertEquals(AuditTargetType.USER, response.targetType());
        assertEquals(2L, response.targetId());

        assertNotNull(response.actor());
        assertEquals(1L, response.actor().id());
        assertEquals("Admin", response.actor().displayName());

        assertNotNull(response.target());
        assertEquals(2L, response.target().id());
        assertEquals("Target User", response.target().displayName());
        assertEquals("ACTIVE", response.target().status());

        verify(auditRecordRepository).findAllWithFilters(
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                eq(AuditTargetType.USER),
                eq(AuditTargetType.MEMBERSHIP),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                isNull(),
                isNull(),
                any(Pageable.class)
        );

        verify(userRepository).findAllById(anySet());
        verifyNoInteractions(membershipRepository, membershipRequestRepository);
    }

    @Test
    void getAuditRecords_shouldResolveMembershipAndMembershipRequestTargets() {
        AuditRecord membershipRecord = createAuditRecord(
                11L, actor, AuditTargetType.MEMBERSHIP, 30L
        );
        AuditRecord requestRecord = createAuditRecord(
                12L, actor, AuditTargetType.MEMBERSHIP_REQUEST, 40L
        );

        Page<AuditRecord> auditPage = new PageImpl<>(
                List.of(membershipRecord, requestRecord),
                PageRequest.of(0, 10),
                2
        );

        Membership membership = mock(Membership.class);
        when(membership.getId()).thenReturn(30L);
        when(membership.getUser()).thenReturn(target);
        when(membership.getStatus()).thenReturn(MembershipStatus.ACTIVE);

        MembershipRequest membershipRequest = mock(MembershipRequest.class);
        when(membershipRequest.getId()).thenReturn(40L);
        when(membershipRequest.getUser()).thenReturn(target);
        when(membershipRequest.getStatus()).thenReturn(MembershipRequestStatus.PENDING);

        when(auditRecordRepository.findAllWithFilters(
                nullable(String.class),
                nullable(AuditAction.class),
                nullable(AuditTargetType.class),
                nullable(Long.class),
                eq(AuditTargetType.USER),
                eq(AuditTargetType.MEMBERSHIP),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                nullable(LocalDateTime.class),
                nullable(LocalDateTime.class),
                any(Pageable.class)
        )).thenReturn(auditPage);

        when(membershipRepository.findAllWithUserByIdIn(anySet()))
                .thenReturn(List.of(membership));
        when(membershipRequestRepository.findAllWithUserByIdIn(anySet()))
                .thenReturn(List.of(membershipRequest));

        AuditRecordPaginationRequest request = new AuditRecordPaginationRequest();

        Page<AuditRecordResponse> result =
                auditRecordService.getAuditRecords(request);

        assertEquals(2, result.getTotalElements());

        AuditTargetResponse membershipTarget = result.getContent().get(0).target();
        assertNotNull(membershipTarget);
        assertEquals(30L, membershipTarget.id());
        assertEquals("Target User", membershipTarget.displayName());
        assertEquals(MembershipStatus.ACTIVE.name(), membershipTarget.status());

        AuditTargetResponse requestTarget = result.getContent().get(1).target();
        assertNotNull(requestTarget);
        assertEquals(40L, requestTarget.id());
        assertEquals("Target User", requestTarget.displayName());
        assertEquals(MembershipRequestStatus.PENDING.name(), requestTarget.status());

        verify(membershipRepository).findAllWithUserByIdIn(anySet());
        verify(membershipRequestRepository).findAllWithUserByIdIn(anySet());
        verify(userRepository, never()).findAllById(anySet());
    }

    // --------------------------------------------------
    // getAuditRecordById()
    // --------------------------------------------------

    @Test
    void getAuditRecordById_shouldReturnDetailWithUserTarget() {
        AuditRecord record = createAuditRecord(
                20L,
                actor,
                AuditTargetType.USER,
                2L
        );

        Map<String, Object> changeSummary = Map.of(
                "oldRole", "USER",
                "newRole", "ADMIN"
        );

        record.setReason("Role update");
        record.setChangeSummary(changeSummary);

        when(auditRecordRepository.findWithActorById(20L))
                .thenReturn(Optional.of(record));

        when(userRepository.findById(2L))
                .thenReturn(Optional.of(target));

        AuditRecordDetailResponse response =
                auditRecordService.getAuditRecordById(20L);

        assertEquals(20L, response.id());
        assertEquals(AuditAction.USER_ROLE_CHANGED, response.action());
        assertEquals(AuditTargetType.USER, response.targetType());
        assertEquals(2L, response.targetId());

        assertNotNull(response.actor());
        assertEquals(1L, response.actor().id());

        assertNotNull(response.target());
        assertEquals(2L, response.target().id());

        assertEquals("Role update", response.reason());
        assertEquals(changeSummary, response.changeSummary());

        verify(auditRecordRepository).findWithActorById(20L);
        verify(userRepository).findById(2L);
    }

    @Test
    void getAuditRecordById_shouldResolveMembershipTarget() {
        AuditRecord record = createAuditRecord(
                21L, actor, AuditTargetType.MEMBERSHIP, 30L
        );

        Membership membership = mock(Membership.class);
        when(membership.getId()).thenReturn(30L);
        when(membership.getUser()).thenReturn(target);
        when(membership.getStatus()).thenReturn(MembershipStatus.LEFT);

        when(auditRecordRepository.findWithActorById(21L))
                .thenReturn(Optional.of(record));
        when(membershipRepository.findWithUserById(30L))
                .thenReturn(Optional.of(membership));

        AuditRecordDetailResponse response =
                auditRecordService.getAuditRecordById(21L);

        assertNotNull(response.target());
        assertEquals(30L, response.target().id());
        assertEquals("Target User", response.target().displayName());
        assertEquals(MembershipStatus.LEFT.name(), response.target().status());

        verify(membershipRepository).findWithUserById(30L);
    }

    @Test
    void getAuditRecordById_shouldResolveMembershipRequestTarget() {
        AuditRecord record = createAuditRecord(
                22L, actor, AuditTargetType.MEMBERSHIP_REQUEST, 40L
        );

        MembershipRequest membershipRequest = mock(MembershipRequest.class);
        when(membershipRequest.getId()).thenReturn(40L);
        when(membershipRequest.getUser()).thenReturn(target);
        when(membershipRequest.getStatus()).thenReturn(MembershipRequestStatus.REJECTED);

        when(auditRecordRepository.findWithActorById(22L))
                .thenReturn(Optional.of(record));
        when(membershipRequestRepository.findWithDetailsById(40L))
                .thenReturn(Optional.of(membershipRequest));

        AuditRecordDetailResponse response =
                auditRecordService.getAuditRecordById(22L);

        assertNotNull(response.target());
        assertEquals(40L, response.target().id());
        assertEquals("Target User", response.target().displayName());
        assertEquals(MembershipRequestStatus.REJECTED.name(), response.target().status());

        verify(membershipRequestRepository).findWithDetailsById(40L);
    }

    @Test
    void getAuditRecordById_shouldThrowWhenAuditRecordNotFound() {
        when(auditRecordRepository.findWithActorById(999L))
                .thenReturn(Optional.empty());

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> auditRecordService.getAuditRecordById(999L)
        );

        assertEquals(
                BusinessErrorCode.AUDIT_RECORD_NOT_FOUND,
                exception.getErrorCode()
        );

        verifyNoInteractions(userRepository, membershipRepository, membershipRequestRepository);
    }

    @Test
    void getAuditRecordById_shouldReturnNullTargetWhenTargetNoLongerExists() {
        AuditRecord record = createAuditRecord(
                23L, actor, AuditTargetType.USER, 999L
        );

        when(auditRecordRepository.findWithActorById(23L))
                .thenReturn(Optional.of(record));
        when(userRepository.findById(999L))
                .thenReturn(Optional.empty());

        AuditRecordDetailResponse response =
                auditRecordService.getAuditRecordById(23L);

        assertNull(response.target());
        verify(userRepository).findById(999L);
    }

    @Test
    void getAuditRecords_shouldPassFiltersAndConvertDateRangeToExclusiveEnd() {
        AuditRecordPaginationRequest request =
                new AuditRecordPaginationRequest();

        request.setKeyword("  admin@example.com  ");
        request.setAction(AuditAction.USER_ROLE_CHANGED);
        request.setTargetType(AuditTargetType.USER);
        request.setTargetId(2L);
        request.setFromDate(LocalDate.of(2026, 12, 1));
        request.setToDate(LocalDate.of(2026, 12, 6));

        when(auditRecordRepository.findAllWithFilters(
                eq("admin@example.com"),
                eq(AuditAction.USER_ROLE_CHANGED),
                eq(AuditTargetType.USER),
                eq(2L),
                eq(AuditTargetType.USER),
                eq(AuditTargetType.MEMBERSHIP),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                any(LocalDateTime.class),
                any(LocalDateTime.class),
                any(Pageable.class)
        )).thenReturn(Page.empty());

        Page<AuditRecordResponse> result =
                auditRecordService.getAuditRecords(request);

        assertTrue(result.isEmpty());

        ArgumentCaptor<LocalDateTime> fromDateCaptor =
                ArgumentCaptor.forClass(LocalDateTime.class);

        ArgumentCaptor<LocalDateTime> toDateCaptor =
                ArgumentCaptor.forClass(LocalDateTime.class);

        verify(auditRecordRepository).findAllWithFilters(
                eq("admin@example.com"),
                eq(AuditAction.USER_ROLE_CHANGED),
                eq(AuditTargetType.USER),
                eq(2L),
                eq(AuditTargetType.USER),
                eq(AuditTargetType.MEMBERSHIP),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                fromDateCaptor.capture(),
                toDateCaptor.capture(),
                any(Pageable.class)
        );

        assertEquals(
                LocalDateTime.of(2026, 12, 1, 0, 0),
                fromDateCaptor.getValue()
        );

        assertEquals(
                LocalDateTime.of(2026, 12, 7, 0, 0),
                toDateCaptor.getValue()
        );

        verifyNoInteractions(userRepository, membershipRepository, membershipRequestRepository);
    }

    // --------------------------------------------------
    // Helpers
    // --------------------------------------------------

    private User createUser(Long id, String displayName, String email) {
        User user = new User();
        user.setId(id);
        user.setDisplayName(displayName);
        user.setEmail(email);
        user.setAvatarUrl(null);
        user.setAccountStatus(com.thienpm.footballclub.user.enums.AccountStatus.ACTIVE);
        return user;
    }

    private AuditRecord createAuditRecord(
            Long id,
            User actor,
            AuditTargetType targetType,
            Long targetId
    ) {
        AuditRecord record = new AuditRecord();
        record.setId(id);
        record.setActor(actor);
        record.setAction(AuditAction.USER_ROLE_CHANGED);
        record.setTargetType(targetType);
        record.setTargetId(targetId);
        record.setOccurredAt(LocalDateTime.now());
        return record;
    }
}
