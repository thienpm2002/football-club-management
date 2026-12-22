package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.Optional;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class FinanceAccessPolicyTest {

    private static final Long MANAGER_ID = 1L;
    private static final Long MEMBER_ID = 2L;

    @Mock
    private UserRepository userRepository;

    @Mock
    private MembershipRepository membershipRepository;

    @InjectMocks
    private FinanceAccessPolicy policy;

    private User userWithRole(Long id, String roleName) {
        User user = mock(User.class, RETURNS_DEEP_STUBS);
        when(user.getId()).thenReturn(id);
        when(user.getRole().getName()).thenReturn(roleName);
        when(userRepository.findById(id)).thenReturn(Optional.of(user));
        return user;
    }

    private void givenActiveMembership(Long userId, boolean active) {
        when(membershipRepository.existsByUser_IdAndStatus(
                userId, MembershipStatus.ACTIVE
        )).thenReturn(active);
    }

    // ===== requireManager =====

    @Test
    void requireManager_returnsUser_whenUserIsManager() {
        User manager = userWithRole(MANAGER_ID, "CLUB_MANAGER");

        assertThat(policy.requireManager(MANAGER_ID)).isSameAs(manager);
    }

    @Test
    void requireManager_throwsForbidden_whenUserIsNotManager() {
        userWithRole(MEMBER_ID, "MEMBER");

        assertBusinessError(
                () -> policy.requireManager(MEMBER_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @Test
    void requireManager_throwsUserNotFound_whenUserDoesNotExist() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertBusinessError(
                () -> policy.requireManager(99L),
                BusinessErrorCode.USER_NOT_FOUND
        );
    }

    // ===== requireViewer: manager hoặc thành viên ACTIVE =====

    @Test
    void requireViewer_allowsManager_evenWithoutMembership() {
        User manager = userWithRole(MANAGER_ID, "CLUB_MANAGER");
        givenActiveMembership(MANAGER_ID, false);

        assertThat(policy.requireViewer(MANAGER_ID)).isSameAs(manager);
    }

    @Test
    void requireViewer_allowsActiveMember() {
        User member = userWithRole(MEMBER_ID, "MEMBER");
        givenActiveMembership(MEMBER_ID, true);

        assertThat(policy.requireViewer(MEMBER_ID)).isSameAs(member);
    }

    @Test
    void requireViewer_throwsForbidden_whenNeitherManagerNorActiveMember() {
        userWithRole(MEMBER_ID, "MEMBER");
        givenActiveMembership(MEMBER_ID, false);

        assertBusinessError(
                () -> policy.requireViewer(MEMBER_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    // ===== requireActiveMember: manager KHÔNG có membership bị từ chối =====

    @Test
    void requireActiveMember_rejectsManagerWithoutMembership() {
        userWithRole(MANAGER_ID, "CLUB_MANAGER");
        givenActiveMembership(MANAGER_ID, false);

        assertBusinessError(
                () -> policy.requireActiveMember(MANAGER_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @Test
    void requireActiveMember_allowsActiveMember() {
        User member = userWithRole(MEMBER_ID, "MEMBER");
        givenActiveMembership(MEMBER_ID, true);

        assertThat(policy.requireActiveMember(MEMBER_ID)).isSameAs(member);
    }

    @Test
    void requireActiveMember_throwsUserNotFound_whenUserDoesNotExist() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertBusinessError(
                () -> policy.requireActiveMember(99L),
                BusinessErrorCode.USER_NOT_FOUND
        );
    }

    // ===== requireActiveMembership =====

    @Test
    void requireActiveMembership_returnsMembership_whenActive() {
        Membership membership = mock(Membership.class);
        when(membershipRepository.findByUser_IdAndStatus(
                MEMBER_ID, MembershipStatus.ACTIVE
        )).thenReturn(Optional.of(membership));

        assertThat(policy.requireActiveMembership(MEMBER_ID))
                .isSameAs(membership);
    }

    @Test
    void requireActiveMembership_throwsForbidden_whenNoActiveMembership() {
        when(membershipRepository.findByUser_IdAndStatus(
                MEMBER_ID, MembershipStatus.ACTIVE
        )).thenReturn(Optional.empty());

        assertBusinessError(
                () -> policy.requireActiveMembership(MEMBER_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    // ===== canView / canBePayer =====

    @Test
    void canView_isTrueForManager_withoutCheckingMembership() {
        User manager = userWithRole(MANAGER_ID, "CLUB_MANAGER");

        assertThat(policy.canView(manager)).isTrue();
        verifyNoInteractions(membershipRepository);
    }

    @Test
    void canBePayer_isTrueOnlyForActiveMembers_notForManagerAlone() {
        User manager = userWithRole(MANAGER_ID, "CLUB_MANAGER");
        givenActiveMembership(MANAGER_ID, false);

        User member = userWithRole(MEMBER_ID, "MEMBER");
        givenActiveMembership(MEMBER_ID, true);

        assertThat(policy.canBePayer(manager)).isFalse();
        assertThat(policy.canBePayer(member)).isTrue();
    }

    @Test
    void isClubManager_isFalse_whenUserHasNoRole() {
        User noRole = mock(User.class);
        when(noRole.getRole()).thenReturn(null);

        assertThat(policy.isClubManager(noRole)).isFalse();
    }
}
