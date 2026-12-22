package com.thienpm.footballclub.membership.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.membership.dto.membershipRequest.CreateMembershipRequest;
import com.thienpm.footballclub.membership.dto.membershipRequest.RejectMembershipRequest;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.entity.MembershipRequest;
import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.membership.repository.MembershipRequestRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import jakarta.persistence.EntityManager;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MembershipRequestServiceTest {

    @Mock
    private AuditRecordService auditRecordService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private MembershipRequestRepository membershipRequestRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private MembershipRepository membershipRepository;

    @Mock
    private AvatarUrlResolver avatarUrlResolver;

    @Mock
    private EntityManager entityManager;

    private MembershipRequestService membershipRequestService;

    private User manager;
    private User applicant;
    private MembershipRequest pendingRequest;

    @BeforeEach
    void setUp() {
        manager = createUser(1L, "CLUB_MANAGER", AccountStatus.ACTIVE);
        applicant = createUser(2L, "USER", AccountStatus.ACTIVE);

        pendingRequest = new MembershipRequest();
        pendingRequest.setId(10L);
        pendingRequest.setUser(applicant);
        pendingRequest.setStatus(MembershipRequestStatus.PENDING);
        pendingRequest.setMessage("Tôi muốn tham gia CLB");

        membershipRequestService = new MembershipRequestService(
                auditRecordService,
                notificationService,
                membershipRequestRepository,
                userRepository,
                membershipRepository,
                avatarUrlResolver
        );

        ReflectionTestUtils.setField(
                membershipRequestService,
                "entityManager",
                entityManager
        );
    }

    // =========================================================
    // CREATE MEMBERSHIP REQUEST
    // =========================================================

    @Test
    void createMembershipRequest_shouldCreatePendingRequest() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(applicant));

        when(membershipRepository.existsByUser_IdAndStatus(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(false);

        when(userRepository.findAllByRole_Name("CLUB_MANAGER"))
                .thenReturn(List.of(manager));

        when(membershipRequestRepository.saveAndFlush(any(MembershipRequest.class)))
                .thenAnswer(invocation -> {
                    MembershipRequest request = invocation.getArgument(0);
                    request.setId(10L);
                    return request;
                });

        var response = membershipRequestService.createMembershipRequest(
                2L,
                new CreateMembershipRequest("Tôi muốn tham gia CLB")
        );

        assertNotNull(response);
        assertEquals(10L, response.id());
        assertEquals(MembershipRequestStatus.PENDING, response.status());
        assertEquals("Tôi muốn tham gia CLB", response.message());

        ArgumentCaptor<MembershipRequest> captor =
                ArgumentCaptor.forClass(MembershipRequest.class);

        verify(membershipRequestRepository).saveAndFlush(captor.capture());

        MembershipRequest savedRequest = captor.getValue();

        assertEquals(applicant, savedRequest.getUser());
        assertEquals(MembershipRequestStatus.PENDING, savedRequest.getStatus());
        assertEquals("Tôi muốn tham gia CLB", savedRequest.getMessage());

        verify(entityManager).refresh(savedRequest);

        verify(notificationService).createNotifications(
                eq(List.of(manager)),
                eq(applicant),
                eq(NotificationType.MEMBERSHIP_REQUEST_CREATED),
                eq("Yêu cầu tham gia CLB mới"),
                eq("User 2 đã gửi yêu cầu tham gia CLB."),
                eq(NotificationResourceType.MEMBERSHIP_REQUEST),
                eq(10L)
        );
    }

    @Test
    void createMembershipRequest_shouldThrowWhenUserNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.createMembershipRequest(
                        99L,
                        new CreateMembershipRequest("Xin tham gia")
                )
        );

        verifyNoInteractions(membershipRequestRepository);
    }

    @Test
    void createMembershipRequest_shouldThrowWhenAlreadyHasPendingRequest() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(applicant));

        when(membershipRepository.existsByUser_IdAndStatus(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(false);

        ConstraintViolationException constraintException =
                new ConstraintViolationException(
                        "Duplicate pending request",
                        null,
                        "uk_membership_requests_one_pending"
                );

        DataIntegrityViolationException exception =
                new DataIntegrityViolationException(
                        "Duplicate pending request",
                        constraintException
                );

        when(membershipRequestRepository.saveAndFlush(any(MembershipRequest.class)))
                .thenThrow(exception);

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.createMembershipRequest(
                        2L,
                        new CreateMembershipRequest("Xin tham gia")
                )
        );

        verify(entityManager, never()).refresh(any());
    }

    @Test
    void createMembershipRequest_shouldRethrowWhenOtherConstraintIsViolated() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(applicant));

        when(membershipRepository.existsByUser_IdAndStatus(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(false);

        ConstraintViolationException constraintException =
                new ConstraintViolationException(
                        "Other constraint",
                        null,
                        "some_other_constraint"
                );

        DataIntegrityViolationException exception =
                new DataIntegrityViolationException(
                        "Other constraint",
                        constraintException
                );

        when(membershipRequestRepository.saveAndFlush(any(MembershipRequest.class)))
                .thenThrow(exception);

        assertSame(
                exception,
                assertThrows(
                        DataIntegrityViolationException.class,
                        () -> membershipRequestService.createMembershipRequest(
                                2L,
                                new CreateMembershipRequest("Xin tham gia")
                        )
                )
        );
    }

    @Test
    void createMembershipRequest_shouldThrowWhenUserIsAlreadyActiveMember() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(applicant));

        when(membershipRepository.existsByUser_IdAndStatus(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(true);

        // When
        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.createMembershipRequest(
                        2L,
                        new CreateMembershipRequest("Xin gia nhập CLB")
                )
        );

        // Then
        verify(membershipRequestRepository, never())
                .saveAndFlush(any(MembershipRequest.class));

        verify(entityManager, never()).refresh(any());

        verify(membershipRepository)
                .existsByUser_IdAndStatus(2L, MembershipStatus.ACTIVE);
    }

    // =========================================================
    // CANCEL MEMBERSHIP REQUEST
    // =========================================================

    @Test
    void cancelMembershipRequest_shouldDeletePendingRequest() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(applicant));

        when(membershipRequestRepository.findByUser_IdAndStatusForUpdate(
                2L,
                MembershipRequestStatus.PENDING
        )).thenReturn(Optional.of(pendingRequest));

        when(userRepository.findAllByRole_Name("CLUB_MANAGER"))
                .thenReturn(List.of(manager));

        membershipRequestService.cancelMembershipRequest(2L);

        verify(membershipRequestRepository).delete(pendingRequest);

        verify(notificationService).createNotifications(
                eq(List.of(manager)),
                eq(applicant),
                eq(NotificationType.MEMBERSHIP_REQUEST_CANCELLED),
                eq("Hủy yêu cầu tham gia CLB"),
                eq("User 2 đã hủy yêu cầu tham gia CLB."),
                eq(NotificationResourceType.MEMBERSHIP_REQUEST),
                eq(10L)
        );
    }

    @Test
    void cancelMembershipRequest_shouldThrowWhenPendingRequestNotFound() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(applicant));

        when(membershipRequestRepository.findByUser_IdAndStatusForUpdate(
                2L,
                MembershipRequestStatus.PENDING
        )).thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.cancelMembershipRequest(2L)
        );

        verify(membershipRequestRepository, never()).delete(any(MembershipRequest.class));
        verifyNoInteractions(notificationService);
    }

    // =========================================================
    // APPROVE MEMBERSHIP REQUEST
    // =========================================================

    @Test
    void approveMembershipRequest_shouldCreateMembershipAndRecordAudit() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));

        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        when(membershipRepository.existsByUser_IdAndStatus(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(false);

        membershipRequestService.approveMembershipRequest(1L, 10L);

        assertEquals(MembershipRequestStatus.APPROVED, pendingRequest.getStatus());
        assertEquals(manager, pendingRequest.getReviewedBy());
        assertNotNull(pendingRequest.getReviewedAt());

        ArgumentCaptor<Membership> membershipCaptor =
                ArgumentCaptor.forClass(Membership.class);

        verify(membershipRepository).save(membershipCaptor.capture());

        Membership savedMembership = membershipCaptor.getValue();

        assertEquals(applicant, savedMembership.getUser());
        assertEquals(MembershipStatus.ACTIVE, savedMembership.getStatus());
        assertEquals(manager, savedMembership.getApprovedBy());
        assertNotNull(savedMembership.getJoinedAt());

        verify(notificationService).createNotification(
                eq(applicant),
                eq(manager),
                eq(NotificationType.MEMBERSHIP_REQUEST_APPROVED),
                eq("Duyệt yêu cầu tham gia CLB"),
                eq("User 1 đã duyệt yêu cầu tham gia CLB của bạn. Bạn chính thức trở thành thành viên của CLB."),
                eq(NotificationResourceType.MEMBERSHIP_REQUEST),
                eq(10L)
        );

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.MEMBERSHIP_REQUEST_APPROVED),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                eq(10L),
                eq(new AuditTargetSnapshot(
                        applicant.getDisplayName(),
                        applicant.getEmail(),
                        MembershipRequestStatus.APPROVED.name()
                )),
                isNull(),
                eq(Map.of(
                        "before", MembershipRequestStatus.PENDING.name(),
                        "after", MembershipRequestStatus.APPROVED.name()
                ))
        );
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenReviewerNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(99L, 10L)
        );

        verifyNoInteractions(membershipRequestRepository, membershipRepository);
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenReviewerIsNotClubManager() {
        User normalUser = createUser(3L, "USER", AccountStatus.ACTIVE);

        when(userRepository.findById(3L)).thenReturn(Optional.of(normalUser));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(3L, 10L)
        );

        verify(membershipRequestRepository, never()).findByIdForUpdate(anyLong());
        verify(membershipRepository, never()).save(any());
        verifyNoInteractions(notificationService);
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenRequestNotFound() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(1L, 99L)
        );

        verify(membershipRepository, never()).save(any());
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenManagerApprovesOwnRequest() {
        MembershipRequest ownRequest = new MembershipRequest();
        ownRequest.setId(11L);
        ownRequest.setUser(manager);
        ownRequest.setStatus(MembershipRequestStatus.PENDING);

        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(11L))
                .thenReturn(Optional.of(ownRequest));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(1L, 11L)
        );

        verify(membershipRepository, never()).save(any());
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenRequestAlreadyProcessed() {
        pendingRequest.setStatus(MembershipRequestStatus.REJECTED);

        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(1L, 10L)
        );

        verify(membershipRepository, never()).save(any());
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenApplicantAccountIsNotActive() {
        applicant.setAccountStatus(AccountStatus.LOCKED);

        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(1L, 10L)
        );

        verify(membershipRepository, never()).save(any());
    }

    @Test
    void approveMembershipRequest_shouldThrowWhenApplicantAlreadyActiveMember() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        when(membershipRepository.existsByUser_IdAndStatus(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(true);

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.approveMembershipRequest(1L, 10L)
        );

        verify(membershipRepository, never()).save(any());
        verify(auditRecordService, never()).record(
                any(), any(), any(), any(), any(), any(), any()
        );
    }

    // =========================================================
    // REJECT MEMBERSHIP REQUEST
    // =========================================================

    @Test
    void rejectMembershipRequest_shouldRejectAndRecordAudit() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        membershipRequestService.rejectMembershipRequest(
                1L,
                10L,
                new RejectMembershipRequest("  Không đủ điều kiện  ")
        );

        assertEquals(MembershipRequestStatus.REJECTED, pendingRequest.getStatus());
        assertEquals(manager, pendingRequest.getReviewedBy());
        assertNotNull(pendingRequest.getReviewedAt());
        assertEquals("Không đủ điều kiện", pendingRequest.getRejectionReason());

        verify(notificationService).createNotification(
                eq(applicant),
                eq(manager),
                eq(NotificationType.MEMBERSHIP_REQUEST_REJECTED),
                eq("Từ chối yêu cầu tham gia CLB"),
                eq("User 1 đã từ chối yêu cầu tham gia CLB của bạn. Lý do: Không đủ điều kiện"),
                eq(NotificationResourceType.MEMBERSHIP_REQUEST),
                eq(10L)
        );

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.MEMBERSHIP_REQUEST_REJECTED),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                eq(10L),
                eq(new AuditTargetSnapshot(
                        applicant.getDisplayName(),
                        applicant.getEmail(),
                        MembershipRequestStatus.REJECTED.name()
                )),
                eq("Không đủ điều kiện"),
                eq(Map.of(
                        "before", MembershipRequestStatus.PENDING.name(),
                        "after", MembershipRequestStatus.REJECTED.name()
                ))
        );

        verify(membershipRepository, never()).save(any());
    }

    @Test
    void rejectMembershipRequest_shouldSetNullWhenReasonIsBlank() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        membershipRequestService.rejectMembershipRequest(
                1L,
                10L,
                new RejectMembershipRequest("   ")
        );

        assertEquals(MembershipRequestStatus.REJECTED, pendingRequest.getStatus());
        assertNull(pendingRequest.getRejectionReason());

        verify(notificationService).createNotification(
                eq(applicant),
                eq(manager),
                eq(NotificationType.MEMBERSHIP_REQUEST_REJECTED),
                eq("Từ chối yêu cầu tham gia CLB"),
                eq("User 1 đã từ chối yêu cầu tham gia CLB của bạn."),
                eq(NotificationResourceType.MEMBERSHIP_REQUEST),
                eq(10L)
        );

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.MEMBERSHIP_REQUEST_REJECTED),
                eq(AuditTargetType.MEMBERSHIP_REQUEST),
                eq(10L),
                eq(new AuditTargetSnapshot(
                        "User 2",
                        "user2@example.com",
                        MembershipRequestStatus.REJECTED.name()
                )),
                isNull(),
                anyMap()
        );
    }

    @Test
    void rejectMembershipRequest_shouldThrowWhenReviewerIsNotClubManager() {
        User normalUser = createUser(3L, "USER", AccountStatus.ACTIVE);

        when(userRepository.findById(3L)).thenReturn(Optional.of(normalUser));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.rejectMembershipRequest(
                        3L,
                        10L,
                        new RejectMembershipRequest("Lý do")
                )
        );

        verify(membershipRequestRepository, never()).findByIdForUpdate(anyLong());
        verifyNoInteractions(notificationService);
    }

    @Test
    void rejectMembershipRequest_shouldThrowWhenManagerRejectsOwnRequest() {
        MembershipRequest ownRequest = new MembershipRequest();
        ownRequest.setId(11L);
        ownRequest.setUser(manager);
        ownRequest.setStatus(MembershipRequestStatus.PENDING);

        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(11L))
                .thenReturn(Optional.of(ownRequest));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.rejectMembershipRequest(
                        1L,
                        11L,
                        new RejectMembershipRequest("Lý do")
                )
        );

        verify(auditRecordService, never()).record(
                any(), any(), any(), any(), any(), any(), any()
        );
    }

    @Test
    void rejectMembershipRequest_shouldThrowWhenRequestAlreadyProcessed() {
        pendingRequest.setStatus(MembershipRequestStatus.APPROVED);

        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(membershipRequestRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(pendingRequest));

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.rejectMembershipRequest(
                        1L,
                        10L,
                        new RejectMembershipRequest("Lý do")
                )
        );

        verify(auditRecordService, never()).record(
                any(), any(), any(), any(), any(), any(), any()
        );
    }

    // =========================================================
    // MANAGER REQUEST DETAIL
    // =========================================================

    @Test
    void getMembershipRequestDetail_shouldThrowWhenRequestNotFound() {
        when(membershipRequestRepository.findWithDetailsById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> membershipRequestService.getMembershipRequestDetail(99L)
        );
    }

    @Test
    void getMembershipRequestDetail_shouldReturnRequestDetail() {
        when(membershipRequestRepository.findWithDetailsById(10L))
                .thenReturn(Optional.of(pendingRequest));

        when(avatarUrlResolver.resolve(applicant)).thenReturn("applicant-avatar");

        var response = membershipRequestService.getMembershipRequestDetail(10L);

        assertNotNull(response);
        assertEquals(10L, response.id());
        assertEquals(MembershipRequestStatus.PENDING, response.status());
        assertEquals("Tôi muốn tham gia CLB", response.message());
        assertNotNull(response.sender());
        assertEquals(2L, response.sender().id());
        assertEquals("applicant-avatar", response.sender().avatarUrl());
    }

    // =========================================================
    // TEST DATA
    // =========================================================

    private User createUser(Long id, String roleName, AccountStatus accountStatus) {
        Role role = new Role();
        role.setName(roleName);
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setAccountStatus(accountStatus);
        user.setEmail("user" + id + "@example.com");
        user.setDisplayName("User " + id);

        return user;
    }
}