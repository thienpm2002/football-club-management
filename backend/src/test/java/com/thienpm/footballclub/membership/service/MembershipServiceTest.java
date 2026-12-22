package com.thienpm.footballclub.membership.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.membership.dto.member.MemberPageRequest;
import com.thienpm.footballclub.membership.dto.member.MemberResponse;
import com.thienpm.footballclub.membership.dto.member.ManagerMemberDetailResponse;
import com.thienpm.footballclub.membership.dto.member.ManagerMemberHistoryResponse;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MembershipServiceTest {

    @Mock
    private MembershipRepository membershipRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuditRecordService auditRecordService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private AvatarUrlResolver avatarUrlResolver;

    private MembershipService membershipService;

    @BeforeEach
    void setUp() {
        membershipService = new MembershipService(
                membershipRepository,
                userRepository,
                auditRecordService,
                notificationService,
                avatarUrlResolver
        );
    }

    // ==================== Leave Club ====================

    @Test
    void leaveClub_shouldChangeStatusAndCreateAuditAndNotification() {
        Long userId = 1L;
        Long membershipId = 10L;

        User member = mock(User.class);
        User manager = mock(User.class);
        Membership membership = mock(Membership.class);

        when(membershipRepository
                .findByUser_IdAndStatusForUpdate(
                        userId,
                        MembershipStatus.ACTIVE
                ))
                .thenReturn(Optional.of(membership));

        when(membership.getUser()).thenReturn(member);
        when(membership.getId()).thenReturn(membershipId);
        when(membership.getStatus()).thenReturn(MembershipStatus.LEFT);

        when(member.getId()).thenReturn(userId);
        when(member.getDisplayName()).thenReturn("Nguyen Van A");
        when(member.getEmail()).thenReturn("member@example.com");

        when(userRepository.findAllByRole_Name("CLUB_MANAGER"))
                .thenReturn(List.of(manager));

        membershipService.leaveClub(userId);

        verify(membership).setStatus(MembershipStatus.LEFT);
        verify(membership).setLeftAt(any(LocalDateTime.class));

        verify(notificationService).createNotifications(
                eq(List.of(manager)),
                eq(member),
                eq(NotificationType.MEMBERSHIP_LEFT),
                eq("Thành viên rời CLB"),
                eq("Nguyen Van A đã tự rời khỏi CLB."),
                eq(NotificationResourceType.MEMBERSHIP),
                eq(membershipId)
        );

        verify(auditRecordService).record(
                eq(member),
                eq(AuditAction.MEMBERSHIP_LEFT),
                eq(AuditTargetType.MEMBERSHIP),
                eq(membershipId),
                eq(new AuditTargetSnapshot(
                        "Nguyen Van A",
                        "member@example.com",
                        MembershipStatus.LEFT.name()
                )),
                isNull(),
                eq(Map.of(
                        "before", MembershipStatus.ACTIVE.name(),
                        "after", MembershipStatus.LEFT.name()
                ))
        );
    }

    @Test
    void leaveClub_shouldDoNothingWhenUserHasNoActiveMembership() {
        Long userId = 1L;

        when(membershipRepository
                .findByUser_IdAndStatusForUpdate(
                        userId,
                        MembershipStatus.ACTIVE
                ))
                .thenReturn(Optional.empty());

        membershipService.leaveClub(userId);

        verify(membershipRepository).findByUser_IdAndStatusForUpdate(
                userId,
                MembershipStatus.ACTIVE
        );

        verifyNoInteractions(auditRecordService, notificationService, userRepository);
    }

    // ==================== Member Directory ====================

    @Test
    void getMembers_shouldThrowForbiddenWhenUserIsNotActiveMember() {
        Long userId = 1L;
        MemberPageRequest request = mock(MemberPageRequest.class);

        when(membershipRepository.existsByUser_IdAndStatus(
                userId,
                MembershipStatus.ACTIVE
        )).thenReturn(false);

        assertThatThrownBy(() -> membershipService.getMembers(userId, request))
                .isInstanceOf(BusinessException.class);

        verify(membershipRepository).existsByUser_IdAndStatus(
                userId,
                MembershipStatus.ACTIVE
        );

        verify(membershipRepository, never()).findMembers(
                any(),
                any(),
                any()
        );
    }

    @Test
    void getMembers_shouldTrimKeywordAndReturnMembers() {
        Long userId = 1L;

        MemberPageRequest request = mock(MemberPageRequest.class);
        Pageable pageable = mock(Pageable.class);

        Page<MemberResponse> expectedPage = new PageImpl<>(List.of());

        when(membershipRepository.existsByUser_IdAndStatus(
                userId,
                MembershipStatus.ACTIVE
        )).thenReturn(true);

        when(request.getKeyword()).thenReturn("  Nguyen Van A  ");

        try (MockedStatic<PaginationHelper> paginationHelper =
                     mockStatic(PaginationHelper.class)) {

            paginationHelper.when(() ->
                    PaginationHelper.toPageable(eq(request), anySet())
            ).thenReturn(pageable);

            when(membershipRepository.findMembers(
                    MembershipStatus.ACTIVE,
                    "Nguyen Van A",
                    pageable
            )).thenReturn(expectedPage);

            Page<MemberResponse> result =
                    membershipService.getMembers(userId, request);

            assertThat(result).isSameAs(expectedPage);

            verify(membershipRepository).findMembers(
                    MembershipStatus.ACTIVE,
                    "Nguyen Van A",
                    pageable
            );
        }
    }

    // ==================== Manager: Remove Member ====================

    @Test
    void removeMember_shouldChangeStatusAndCreateAuditAndNotification() {
        Long managerId = 2L;
        Long memberId = 1L;
        Long membershipId = 10L;

        User manager = mock(User.class, RETURNS_DEEP_STUBS);
        User removedMember = mock(User.class);
        Membership membership = mock(Membership.class);

        when(manager.getRole().getName()).thenReturn("CLUB_MANAGER");
        when(manager.getDisplayName()).thenReturn("Manager");

        when(userRepository.findById(managerId))
                .thenReturn(Optional.of(manager));

        when(membershipRepository.findByIdAndStatusForUpdate(
                membershipId,
                MembershipStatus.ACTIVE
        )).thenReturn(Optional.of(membership));

        when(membership.getId()).thenReturn(membershipId);
        when(membership.getUser()).thenReturn(removedMember);
        when(membership.getStatus()).thenReturn(MembershipStatus.LEFT);

        when(removedMember.getId()).thenReturn(memberId);
        when(removedMember.getDisplayName()).thenReturn("Removed Member");
        when(removedMember.getEmail()).thenReturn("member@example.com");

        membershipService.removeMember(managerId, membershipId);

        verify(membership).setStatus(MembershipStatus.LEFT);
        verify(membership).setLeftAt(any(LocalDateTime.class));

        verify(notificationService).createNotification(
                eq(removedMember),
                eq(manager),
                eq(NotificationType.MEMBERSHIP_REMOVED),
                eq("Xóa thành viên khỏi CLB"),
                eq("Manager đã xóa bạn khỏi CLB."),
                eq(NotificationResourceType.MEMBERSHIP),
                eq(membershipId)
        );

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.MEMBERSHIP_REMOVED),
                eq(AuditTargetType.MEMBERSHIP),
                eq(membershipId),
                eq(new AuditTargetSnapshot(
                        "Removed Member",
                        "member@example.com",
                        MembershipStatus.LEFT.name()
                )),
                isNull(),
                eq(Map.of(
                        "before", MembershipStatus.ACTIVE.name(),
                        "after", MembershipStatus.LEFT.name()
                ))
        );
    }

    @Test
    void removeMember_shouldThrowForbiddenWhenUserIsNotClubManager() {
        Long userId = 2L;
        Long membershipId = 10L;

        User user = mock(User.class, RETURNS_DEEP_STUBS);

        when(user.getRole().getName()).thenReturn("ADMIN");
        when(userRepository.findById(userId))
                .thenReturn(Optional.of(user));

        assertThatThrownBy(() ->
                membershipService.removeMember(userId, membershipId)
        ).isInstanceOf(BusinessException.class);

        verify(membershipRepository, never()).findByIdAndStatusForUpdate(
                anyLong(),
                any()
        );

        verifyNoInteractions(auditRecordService, notificationService);
    }

    // ==================== Manager: Member Details ====================

    @Test
    void getMemberDetails_shouldReturnDetailsWithReviewer() {
        Long membershipId = 10L;

        User member = mock(User.class);
        User reviewer = mock(User.class);
        Membership membership = mock(Membership.class);

        LocalDateTime joinedAt = LocalDateTime.of(2026, 1, 1, 10, 0);
        LocalDateTime leftAt = null;

        when(membershipRepository.findWithDetailsById(membershipId))
                .thenReturn(Optional.of(membership));

        when(membership.getId()).thenReturn(membershipId);
        when(membership.getUser()).thenReturn(member);
        when(membership.getApprovedBy()).thenReturn(reviewer);
        when(membership.getStatus()).thenReturn(MembershipStatus.ACTIVE);
        when(membership.getJoinedAt()).thenReturn(joinedAt);
        when(membership.getLeftAt()).thenReturn(leftAt);

        when(member.getId()).thenReturn(1L);
        when(member.getDisplayName()).thenReturn("Nguyen Van A");
        when(member.getEmail()).thenReturn("member@example.com");
        when(member.getPhone()).thenReturn("0123456789");

        when(reviewer.getId()).thenReturn(2L);
        when(reviewer.getDisplayName()).thenReturn("Manager");
        when(reviewer.getEmail()).thenReturn("manager@example.com");

        when(avatarUrlResolver.resolve(member)).thenReturn("member-avatar");
        when(avatarUrlResolver.resolve(reviewer)).thenReturn("reviewer-avatar");

        ManagerMemberDetailResponse result =
                membershipService.getMemberDetails(membershipId);

        assertThat(result).isNotNull();

        verify(membershipRepository).findWithDetailsById(membershipId);
        verify(avatarUrlResolver).resolve(member);
        verify(avatarUrlResolver).resolve(reviewer);
    }

    @Test
    void getMemberDetails_shouldThrowWhenMembershipNotFound() {
        Long membershipId = 999L;

        when(membershipRepository.findWithDetailsById(membershipId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                membershipService.getMemberDetails(membershipId)
        ).isInstanceOf(BusinessException.class);

        verifyNoInteractions(avatarUrlResolver);
    }

    // ==================== Manager: Member History ====================

    @Test
    void getMemberHistory_shouldQueryLeftMemberships() {
        MemberPageRequest request = mock(MemberPageRequest.class);
        Pageable pageable = mock(Pageable.class);

        Page<ManagerMemberHistoryResponse> expectedPage =
                new PageImpl<>(List.of());

        when(request.getKeyword()).thenReturn("  ");

        try (MockedStatic<PaginationHelper> paginationHelper =
                     mockStatic(PaginationHelper.class)) {

            paginationHelper.when(() ->
                    PaginationHelper.toPageable(eq(request), anySet())
            ).thenReturn(pageable);

            when(membershipRepository.findManagerMemberHistory(
                    MembershipStatus.LEFT,
                    null,
                    pageable
            )).thenReturn(expectedPage);

            Page<ManagerMemberHistoryResponse> result =
                    membershipService.getMemberHistory(request);

            assertThat(result).isSameAs(expectedPage);

            verify(membershipRepository).findManagerMemberHistory(
                    MembershipStatus.LEFT,
                    null,
                    pageable
            );
        }
    }
}
