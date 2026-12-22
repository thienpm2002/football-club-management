package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.dto.campaign.*;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.campaign.CampaignType;
import com.thienpm.footballclub.finance.enums.contribution.CampaignContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import com.thienpm.footballclub.finance.repository.CampaignMemberRepository;
import com.thienpm.footballclub.finance.repository.ContributionCampaignRepository;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ContributionCampaignServiceTest {

    private static final Long MANAGER_ID = 1L;
    private static final Long MEMBER_ID = 2L;
    private static final Long CAMPAIGN_ID = 5L;

    private static final LocalDateTime START = LocalDateTime.of(2026, 12, 1, 0, 0);
    private static final LocalDateTime END = LocalDateTime.of(2026, 12, 31, 23, 59);

    @Mock
    private NotificationService notificationService;
    @Mock
    private AuditRecordService auditRecordService;
    @Mock
    private ContributionCampaignRepository contributionCampaignRepository;
    @Mock
    private MembershipRepository membershipRepository;
    @Mock
    private CampaignMemberRepository campaignMemberRepository;
    @Mock
    private ContributionRepository contributionRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private AvatarUrlResolver avatarUrlResolver;
    @Mock
    private FinanceAccessPolicy accessPolicy;

    @InjectMocks
    private ContributionCampaignService service;

    @Captor
    private ArgumentCaptor<Map<String, Object>> auditDetails;

    private User manager;
    private ContributionCampaign campaign;

    private User user(Long id, String displayName) {
        User user = mock(User.class);
        when(user.getId()).thenReturn(id);
        when(user.getDisplayName()).thenReturn(displayName);
        when(user.getEmail()).thenReturn("user" + id + "@club.test");
        return user;
    }

    @BeforeEach
    void setUp() {
        manager = user(MANAGER_ID, "Quản lý A");
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);

        campaign = new ContributionCampaign();
        campaign.setId(CAMPAIGN_ID);
        campaign.setName("Quỹ tháng 12");
        campaign.setDescription("Mô tả");
        campaign.setCampaignType(CampaignType.MONTHLY);
        campaign.setPeriodMonth(12);
        campaign.setPeriodYear(2026);
        campaign.setStatus(CampaignStatus.DRAFT);
        campaign.setStartAt(START);
        campaign.setEndAt(END);
        campaign.setCreatedBy(manager);

        when(contributionCampaignRepository.findById(CAMPAIGN_ID))
                .thenReturn(Optional.of(campaign));
        when(contributionCampaignRepository.findByIdForUpdate(CAMPAIGN_ID))
                .thenReturn(Optional.of(campaign));
        when(contributionCampaignRepository.findWithUserById(CAMPAIGN_ID))
                .thenReturn(Optional.of(campaign));
        when(contributionCampaignRepository.saveAndFlush(any(ContributionCampaign.class)))
                .thenAnswer(invocation -> {
                    ContributionCampaign saved = invocation.getArgument(0);
                    if (saved.getId() == null) {
                        saved.setId(CAMPAIGN_ID);
                    }
                    return saved;
                });
    }

    private void givenActiveMembers(User... users) {
        List<Membership> memberships = java.util.Arrays.stream(users)
                .map(user -> {
                    Membership membership = mock(Membership.class);
                    when(membership.getUser()).thenReturn(user);
                    return membership;
                })
                .toList();

        when(membershipRepository.findAllWithUserByStatus(MembershipStatus.ACTIVE))
                .thenReturn(memberships);
    }

    private void verifyNotifiedOnly(
            User recipient,
            NotificationType type,
            String title
    ) {
        verify(notificationService).createNotifications(
                argThat(recipients -> recipients.size() == 1
                        && recipients.contains(recipient)),
                eq(manager),
                eq(type),
                eq(title),
                anyString(),
                eq(NotificationResourceType.CONTRIBUTION_CAMPAIGN),
                eq(CAMPAIGN_ID)
        );
    }

    private void verifyNeverSaved() {
        verify(contributionCampaignRepository, never()).saveAndFlush(any());
    }

    // =====================================================
    // createContributionCampaign
    // =====================================================

    private CreateContributionCampaignRequest createRequest(
            CampaignType type, Integer month, Integer year,
            LocalDateTime startAt, LocalDateTime endAt
    ) {
        return new CreateContributionCampaignRequest(
                "  Quỹ tháng 12  ", "   ", type, month, year, startAt, endAt
        );
    }

    @Test
    void create_savesDraftCampaign_withTrimmedNameAndBlankDescriptionAsNull() {
        ContributionCampaignResponse response = service.createContributionCampaign(
                MANAGER_ID,
                createRequest(CampaignType.MONTHLY, 12, 2026, START, END)
        );

        ArgumentCaptor<ContributionCampaign> saved =
                ArgumentCaptor.forClass(ContributionCampaign.class);
        verify(contributionCampaignRepository).saveAndFlush(saved.capture());

        ContributionCampaign created = saved.getValue();
        assertThat(created.getName()).isEqualTo("Quỹ tháng 12");
        assertThat(created.getDescription()).isNull();
        assertThat(created.getStatus()).isEqualTo(CampaignStatus.DRAFT);
        assertThat(created.getCreatedBy()).isSameAs(manager);
        assertThat(created.getCampaignType()).isEqualTo(CampaignType.MONTHLY);
        assertThat(created.getPeriodMonth()).isEqualTo(12);
        assertThat(created.getPeriodYear()).isEqualTo(2026);

        assertThat(response.status()).isEqualTo(CampaignStatus.DRAFT);

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.CONTRIBUTION_CAMPAIGN_CREATED),
                eq(AuditTargetType.CONTRIBUTION_CAMPAIGN),
                eq(CAMPAIGN_ID),
                any(), isNull(), any()
        );
        // Tạo đợt (còn nháp) chưa thông báo cho ai.
        verifyNoInteractions(notificationService);
    }

    @Test
    void create_supplementaryCampaignWithoutPeriod_isAccepted() {
        service.createContributionCampaign(
                MANAGER_ID,
                createRequest(CampaignType.SUPPLEMENTARY, null, null, START, null)
        );

        verify(contributionCampaignRepository).saveAndFlush(any());
    }

    @ParameterizedTest(name = "{0}: month={1}, year={2}")
    @CsvSource(nullValues = "null", value = {
            "MONTHLY,       null, 2026",
            "MONTHLY,       12,   null",
            "MONTHLY,       null, null",
            "SUPPLEMENTARY, 12,   null",
            "SUPPLEMENTARY, null, 2026",
            "SUPPLEMENTARY, 12,   2026"
    })
    void create_invalidPeriodForCampaignType_isRejected(
            CampaignType type, Integer month, Integer year
    ) {
        assertBusinessError(
                () -> service.createContributionCampaign(
                        MANAGER_ID, createRequest(type, month, year, START, END)
                ),
                BusinessErrorCode.INVALID_CAMPAIGN_PERIOD
        );
        verifyNeverSaved();
    }

    @Test
    void create_endBeforeStart_isRejected() {
        assertBusinessError(
                () -> service.createContributionCampaign(
                        MANAGER_ID,
                        createRequest(CampaignType.MONTHLY, 12, 2026, START, START.minusSeconds(1))
                ),
                BusinessErrorCode.INVALID_END_AT
        );
        verifyNeverSaved();
    }

    @Test
    void create_endEqualToStart_isAccepted() {
        service.createContributionCampaign(
                MANAGER_ID,
                createRequest(CampaignType.MONTHLY, 12, 2026, START, START)
        );

        verify(contributionCampaignRepository).saveAndFlush(any());
    }

    @Test
    void create_secondCampaignForTheSameMonth_mapsToMonthAlreadyExists() {
        doThrow(new DataIntegrityViolationException(
                "Duplicate entry for key 'uk_campaigns_monthly_period'"
        )).when(contributionCampaignRepository)
                .saveAndFlush(any(ContributionCampaign.class));

        assertBusinessError(
                () -> service.createContributionCampaign(
                        MANAGER_ID,
                        createRequest(CampaignType.MONTHLY, 12, 2026, START, END)
                ),
                BusinessErrorCode.CAMPAIGN_MONTH_ALREADY_EXISTS
        );
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void create_monthDuplicateDetectedThroughHibernateConstraintName() {
        ConstraintViolationException cause = new ConstraintViolationException(
                "duplicate", new SQLException("dup"), "uk_campaigns_monthly_period"
        );
        doThrow(new DataIntegrityViolationException("could not execute", cause))
                .when(contributionCampaignRepository)
                .saveAndFlush(any(ContributionCampaign.class));

        assertBusinessError(
                () -> service.createContributionCampaign(
                        MANAGER_ID,
                        createRequest(CampaignType.MONTHLY, 12, 2026, START, END)
                ),
                BusinessErrorCode.CAMPAIGN_MONTH_ALREADY_EXISTS
        );
    }

    @Test
    void create_rethrowsOtherIntegrityViolations() {
        doThrow(new DataIntegrityViolationException("another constraint"))
                .when(contributionCampaignRepository)
                .saveAndFlush(any(ContributionCampaign.class));

        assertThatThrownBy(() -> service.createContributionCampaign(
                MANAGER_ID,
                createRequest(CampaignType.MONTHLY, 12, 2026, START, END)
        )).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void create_rejectsNonManager() {
        when(accessPolicy.requireManager(MEMBER_ID))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.createContributionCampaign(
                        MEMBER_ID,
                        createRequest(CampaignType.MONTHLY, 12, 2026, START, END)
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(contributionCampaignRepository);
    }

    // =====================================================
    // updateContributionCampaign: chỉ sửa được khi còn DRAFT
    // =====================================================

    private UpdateContributionCampaignRequest updateRequest(String name) {
        return new UpdateContributionCampaignRequest(
                name, "Mô tả", CampaignType.MONTHLY, 12, 2026, START, END
        );
    }

    @Test
    void update_changingOnlyTheName_auditsOnlyTheName() {
        service.updateContributionCampaign(
                MANAGER_ID, CAMPAIGN_ID, updateRequest("  Quỹ tháng 12 (sửa)  ")
        );

        assertThat(campaign.getName()).isEqualTo("Quỹ tháng 12 (sửa)");

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.CONTRIBUTION_CAMPAIGN_UPDATED),
                eq(AuditTargetType.CONTRIBUTION_CAMPAIGN),
                eq(CAMPAIGN_ID),
                any(), isNull(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsOnlyKeys("name");
        @SuppressWarnings("unchecked")
        Map<String, Object> name =
                (Map<String, Object>) auditDetails.getValue().get("name");

        assertThat(name)
                .containsEntry("before", "Quỹ tháng 12")
                .containsEntry("after", "Quỹ tháng 12 (sửa)");
    }

    @Test
    void update_withIdenticalValues_doesNotAudit() {
        service.updateContributionCampaign(
                MANAGER_ID, CAMPAIGN_ID, updateRequest("Quỹ tháng 12")
        );

        verifyNoInteractions(auditRecordService);
    }

    @ParameterizedTest
    @EnumSource(value = CampaignStatus.class, names = {"ACTIVE", "CLOSED", "CANCELLED"})
    void update_campaignThatIsNoLongerDraft_isNotEditable(CampaignStatus status) {
        campaign.setStatus(status);

        assertBusinessError(
                () -> service.updateContributionCampaign(
                        MANAGER_ID, CAMPAIGN_ID, updateRequest("Tên mới")
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_EDITABLE
        );
        assertThat(campaign.getName()).isEqualTo("Quỹ tháng 12");
        verifyNeverSaved();
    }

    @Test
    void update_validatesThePeriodLikeCreate() {
        assertBusinessError(
                () -> service.updateContributionCampaign(
                        MANAGER_ID, CAMPAIGN_ID,
                        new UpdateContributionCampaignRequest(
                                "Tên", null, CampaignType.SUPPLEMENTARY, 12, 2026, START, END
                        )
                ),
                BusinessErrorCode.INVALID_CAMPAIGN_PERIOD
        );
        verifyNeverSaved();
    }

    @Test
    void update_toAMonthThatAlreadyHasACampaign_mapsToMonthAlreadyExists() {
        doThrow(new DataIntegrityViolationException(
                "Duplicate entry for key 'uk_campaigns_monthly_period'"
        )).when(contributionCampaignRepository)
                .saveAndFlush(any(ContributionCampaign.class));

        assertBusinessError(
                () -> service.updateContributionCampaign(
                        MANAGER_ID, CAMPAIGN_ID, updateRequest("Tên mới")
                ),
                BusinessErrorCode.CAMPAIGN_MONTH_ALREADY_EXISTS
        );
    }

    @Test
    void update_unknownCampaign_isNotFound() {
        when(contributionCampaignRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.updateContributionCampaign(
                        MANAGER_ID, 999L, updateRequest("Tên mới")
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
        );
    }

    // =====================================================
    // openContributionCampaign
    // =====================================================

    @Test
    void open_activatesDraft_auditsStatusChange_andNotifiesMembersExceptManager() {
        User otherMember = user(3L, "Thành viên B");
        givenActiveMembers(manager, otherMember);

        service.openContributionCampaign(MANAGER_ID, CAMPAIGN_ID);

        assertThat(campaign.getStatus()).isEqualTo(CampaignStatus.ACTIVE);

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.CONTRIBUTION_CAMPAIGN_OPENED),
                eq(AuditTargetType.CONTRIBUTION_CAMPAIGN),
                eq(CAMPAIGN_ID),
                any(), any(), auditDetails.capture()
        );
        @SuppressWarnings("unchecked")
        Map<String, Object> status =
                (Map<String, Object>) auditDetails.getValue().get("status");

        assertThat(status)
                .containsEntry("before", "DRAFT")
                .containsEntry("after", "ACTIVE");

        verifyNotifiedOnly(
                otherMember,
                NotificationType.OPEN_CONTRIBUTION_CAMPAIGN,
                "Đợt đóng góp mới"
        );
    }

    @ParameterizedTest
    @EnumSource(value = CampaignStatus.class, names = {"ACTIVE", "CLOSED", "CANCELLED"})
    void open_campaignThatIsNotDraft_isRejected(CampaignStatus status) {
        campaign.setStatus(status);

        assertBusinessError(
                () -> service.openContributionCampaign(MANAGER_ID, CAMPAIGN_ID),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_OPENABLE
        );
        assertThat(campaign.getStatus()).isEqualTo(status);
        verifyNoInteractions(auditRecordService, notificationService);
    }

    @Test
    void open_unknownCampaign_isNotFound() {
        when(contributionCampaignRepository.findByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.openContributionCampaign(MANAGER_ID, 999L),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
        );
    }

    @Test
    void open_rejectsNonManager() {
        when(accessPolicy.requireManager(MEMBER_ID))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.openContributionCampaign(MEMBER_ID, CAMPAIGN_ID),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(contributionCampaignRepository, notificationService);
    }

    // =====================================================
    // closeContributionCampaign
    // =====================================================

    @Test
    void close_closesActiveCampaign_andNotifiesMembersExceptManager() {
        campaign.setStatus(CampaignStatus.ACTIVE);
        User otherMember = user(3L, "Thành viên B");
        givenActiveMembers(manager, otherMember);

        service.closeContributionCampaign(MANAGER_ID, CAMPAIGN_ID);

        assertThat(campaign.getStatus()).isEqualTo(CampaignStatus.CLOSED);
        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.CONTRIBUTION_CAMPAIGN_CLOSED),
                any(), eq(CAMPAIGN_ID), any(), any(), any()
        );
        verifyNotifiedOnly(
                otherMember,
                NotificationType.CLOSE_CONTRIBUTION_CAMPAIGN,
                "Đợt đóng góp đã đóng"
        );
    }

    @ParameterizedTest
    @EnumSource(value = CampaignStatus.class, names = {"DRAFT", "CLOSED", "CANCELLED"})
    void close_campaignThatIsNotActive_isRejected(CampaignStatus status) {
        campaign.setStatus(status);

        assertBusinessError(
                () -> service.closeContributionCampaign(MANAGER_ID, CAMPAIGN_ID),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_CLOSABLE
        );
        assertThat(campaign.getStatus()).isEqualTo(status);
        verifyNoInteractions(auditRecordService, notificationService);
    }

    // =====================================================
    // cancelContributionCampaign
    // =====================================================

    @Test
    void cancel_cancelsActiveCampaign_withTrimmedReason_andNotifiesMembers() {
        campaign.setStatus(CampaignStatus.ACTIVE);
        User otherMember = user(3L, "Thành viên B");
        givenActiveMembers(manager, otherMember);

        service.cancelContributionCampaign(
                MANAGER_ID, CAMPAIGN_ID,
                new CancelContributionCampaignRequest("  Trùng đợt  ")
        );

        assertThat(campaign.getStatus()).isEqualTo(CampaignStatus.CANCELLED);
        assertThat(campaign.getCancelReason()).isEqualTo("Trùng đợt");

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.CONTRIBUTION_CAMPAIGN_CANCELLED),
                any(), eq(CAMPAIGN_ID), any(),
                eq("Trùng đợt"),
                auditDetails.capture()
        );
        @SuppressWarnings("unchecked")
        Map<String, Object> status =
                (Map<String, Object>) auditDetails.getValue().get("status");

        assertThat(status)
                .containsEntry("before", "ACTIVE")
                .containsEntry("after", "CANCELLED");

        verifyNotifiedOnly(
                otherMember,
                NotificationType.CANCEL_CONTRIBUTION_CAMPAIGN,
                "Đợt đóng góp đã hủy"
        );
    }

    @Test
    void cancel_draftCampaignCanBeCancelled_withoutNotifyingMembers() {
        service.cancelContributionCampaign(
                MANAGER_ID, CAMPAIGN_ID, new CancelContributionCampaignRequest("Nhập nhầm")
        );

        assertThat(campaign.getStatus()).isEqualTo(CampaignStatus.CANCELLED);
        verifyNoInteractions(notificationService, membershipRepository);
    }

    @ParameterizedTest
    @EnumSource(value = CampaignStatus.class, names = {"CLOSED", "CANCELLED"})
    void cancel_campaignAlreadyFinished_isRejected(CampaignStatus status) {
        campaign.setStatus(status);

        assertBusinessError(
                () -> service.cancelContributionCampaign(
                        MANAGER_ID, CAMPAIGN_ID, new CancelContributionCampaignRequest("x")
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_CANCELLABLE
        );
        assertThat(campaign.getStatus()).isEqualTo(status);
        verifyNoInteractions(auditRecordService, notificationService);
    }

    // =====================================================
    // getMemberCampaignDetail: thành viên không thấy mọi đợt
    // =====================================================

    private static final LocalDateTime JOINED_AT = LocalDateTime.of(2026, 12, 10, 8, 0);

    private void givenMemberJoinedAt(LocalDateTime joinedAt) {
        Membership membership = mock(Membership.class);
        when(membership.getJoinedAt()).thenReturn(joinedAt);
        when(accessPolicy.requireActiveMembership(MEMBER_ID)).thenReturn(membership);
    }

    @Test
    void memberDetail_showsActiveCampaign() {
        givenMemberJoinedAt(JOINED_AT);
        campaign.setStatus(CampaignStatus.ACTIVE);

        ContributionCampaignDetailResponse detail =
                service.getMemberCampaignDetail(MEMBER_ID, CAMPAIGN_ID);

        assertThat(detail.id()).isEqualTo(CAMPAIGN_ID);
        assertThat(detail.createdBy().displayName()).isEqualTo("Quản lý A");
    }

    @Test
    void memberDetail_hidesDraftCampaign() {
        givenMemberJoinedAt(JOINED_AT);
        campaign.setStatus(CampaignStatus.DRAFT);

        assertBusinessError(
                () -> service.getMemberCampaignDetail(MEMBER_ID, CAMPAIGN_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @ParameterizedTest
    @EnumSource(value = CampaignStatus.class, names = {"CLOSED", "CANCELLED"})
    void memberDetail_finishedCampaignThatEndedBeforeMemberJoined_isHidden(
            CampaignStatus status
    ) {
        givenMemberJoinedAt(JOINED_AT);
        campaign.setStatus(status);
        campaign.setUpdatedAt(JOINED_AT.minusDays(1));

        assertBusinessError(
                () -> service.getMemberCampaignDetail(MEMBER_ID, CAMPAIGN_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @ParameterizedTest
    @EnumSource(value = CampaignStatus.class, names = {"CLOSED", "CANCELLED"})
    void memberDetail_finishedCampaignThatEndedAfterMemberJoined_isVisible(
            CampaignStatus status
    ) {
        givenMemberJoinedAt(JOINED_AT);
        campaign.setStatus(status);
        campaign.setUpdatedAt(JOINED_AT.plusDays(1));

        assertThat(service.getMemberCampaignDetail(MEMBER_ID, CAMPAIGN_ID).status())
                .isEqualTo(status);
    }

    @Test
    void memberDetail_rejectsNonMember() {
        when(accessPolicy.requireActiveMembership(MEMBER_ID))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.getMemberCampaignDetail(MEMBER_ID, CAMPAIGN_ID),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(contributionCampaignRepository);
    }

    @Test
    void memberDetail_unknownCampaign_isNotFound() {
        givenMemberJoinedAt(JOINED_AT);
        when(contributionCampaignRepository.findWithUserById(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.getMemberCampaignDetail(MEMBER_ID, 999L),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
        );
    }

    // =====================================================
    // getCampaignMembers: trạng thái từng thành viên trong đợt
    // =====================================================

    private void givenRequesterIsManager() {
        when(accessPolicy.requireUser(MANAGER_ID)).thenReturn(manager);
        when(accessPolicy.isClubManager(manager)).thenReturn(true);
    }

    private User givenRequesterIsMember(LocalDateTime joinedAt) {
        User member = user(MEMBER_ID, "Thành viên Z");
        when(accessPolicy.requireUser(MEMBER_ID)).thenReturn(member);
        when(accessPolicy.isClubManager(member)).thenReturn(false);
        givenMemberJoinedAt(joinedAt);
        return member;
    }

    private Membership membershipOf(User user) {
        Membership membership = mock(Membership.class);
        when(membership.getUser()).thenReturn(user);
        return membership;
    }

    private Contribution contribution(
            Long id, User contributor, ContributionStatus status, long amount
    ) {
        Contribution contribution = new Contribution();
        contribution.setId(id);
        contribution.setContributor(contributor);
        contribution.setCampaign(campaign);
        contribution.setStatus(status);
        contribution.setAmount(amount);
        return contribution;
    }

    private Payment payment(
            Long id, Contribution contribution,
            PaymentMethod method, PaymentStatus status
    ) {
        Payment payment = new Payment();
        payment.setId(id);
        payment.setContribution(contribution);
        payment.setPaymentMethod(method);
        payment.setStatus(status);
        payment.setConfirmedAt(LocalDateTime.of(2026, 12, 15, 9, 0));
        return payment;
    }

    private CampaignMemberContributionResponse byMember(
            Page<CampaignMemberContributionResponse> page, Long memberId
    ) {
        return page.getContent().stream()
                .filter(row -> row.memberId().equals(memberId))
                .findFirst()
                .orElseThrow();
    }

    @Test
    void members_confirmedContributionWithoutSucceededPayment_isStillShownAsPaid() {
        givenRequesterIsManager();

        User paid = user(11L, "B");
        List<Membership> memberships = List.of(membershipOf(paid));
        when(campaignMemberRepository.findCampaignMembers(
                eq(CAMPAIGN_ID), eq(MembershipStatus.ACTIVE),
                any(), any(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(memberships));

        Contribution confirmed = contribution(
                21L, paid, ContributionStatus.CONFIRMED, 50_000
        );
        LocalDateTime confirmedAt = LocalDateTime.of(2026, 12, 15, 9, 0);
        confirmed.setConfirmedAt(confirmedAt);

        when(contributionRepository.findAllByCampaign_IdAndContributor_IdIn(
                eq(CAMPAIGN_ID), anyList()
        )).thenReturn(List.of(confirmed));
        when(paymentRepository.findCampaignMemberPayments(anyList()))
                .thenReturn(List.of());

        Page<CampaignMemberContributionResponse> page = service.getCampaignMembers(
                MANAGER_ID, CAMPAIGN_ID, new CampaignMemberFilterRequest()
        );

        CampaignMemberContributionResponse row = byMember(page, 11L);
        assertThat(row.status()).isEqualTo(CampaignContributionStatus.PAID);
        assertThat(row.paymentId()).isNull();
        assertThat(row.paymentMethod()).isNull();
        assertThat(row.confirmedAt()).isEqualTo(confirmedAt);
    }

    @Test
    void members_derivesPaymentStatusForEachMember() {
        givenRequesterIsManager();

        User noContribution = user(10L, "A");
        User paid = user(11L, "B");
        User awaitingCash = user(12L, "C");
        User pendingOnline = user(13L, "D");
        User cancelled = user(14L, "E");
        User pendingNoPayment = user(15L, "F");

        // Tạo mock trước, rồi mới stub: Mockito không cho stub lồng trong thenReturn(...).
        List<Membership> memberships = List.of(
                membershipOf(noContribution),
                membershipOf(paid),
                membershipOf(awaitingCash),
                membershipOf(pendingOnline),
                membershipOf(cancelled),
                membershipOf(pendingNoPayment)
        );

        when(campaignMemberRepository.findCampaignMembers(
                eq(CAMPAIGN_ID), eq(MembershipStatus.ACTIVE),
                any(), any(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(memberships));

        Contribution cPaid = contribution(21L, paid, ContributionStatus.CONFIRMED, 50_000);
        Contribution cAwaiting = contribution(22L, awaitingCash, ContributionStatus.PENDING, 60_000);
        Contribution cOnline = contribution(23L, pendingOnline, ContributionStatus.PENDING, 70_000);
        Contribution cCancelled = contribution(24L, cancelled, ContributionStatus.CANCELLED, 80_000);
        Contribution cNoPayment = contribution(25L, pendingNoPayment, ContributionStatus.PENDING, 90_000);

        when(contributionRepository.findAllByCampaign_IdAndContributor_IdIn(
                eq(CAMPAIGN_ID), anyList()
        )).thenReturn(List.of(cPaid, cAwaiting, cOnline, cCancelled, cNoPayment));

        List<Payment> payments = List.of(
                payment(31L, cPaid, PaymentMethod.CASH, PaymentStatus.SUCCEEDED),
                payment(32L, cAwaiting, PaymentMethod.CASH, PaymentStatus.PENDING),
                payment(33L, cOnline, PaymentMethod.ONLINE_GATEWAY, PaymentStatus.PENDING),
                payment(34L, cNoPayment, PaymentMethod.CASH, PaymentStatus.CANCELLED)
        );

        when(paymentRepository.findCampaignMemberPayments(anyList()))
                .thenReturn(payments);

        Page<CampaignMemberContributionResponse> page = service.getCampaignMembers(
                MANAGER_ID, CAMPAIGN_ID, new CampaignMemberFilterRequest()
        );

        CampaignMemberContributionResponse none = byMember(page, 10L);
        assertThat(none.status()).isEqualTo(CampaignContributionStatus.NOT_CREATED);
        assertThat(none.contributionId()).isNull();

        CampaignMemberContributionResponse paidRow = byMember(page, 11L);
        assertThat(paidRow.status()).isEqualTo(CampaignContributionStatus.PAID);
        assertThat(paidRow.amount()).isEqualTo(50_000L);
        assertThat(paidRow.paymentId()).isEqualTo(31L);
        assertThat(paidRow.paymentMethod()).isEqualTo(PaymentMethod.CASH);
        assertThat(paidRow.confirmedAt()).isNotNull();

        CampaignMemberContributionResponse awaiting = byMember(page, 12L);
        assertThat(awaiting.status())
                .isEqualTo(CampaignContributionStatus.AWAITING_CONFIRMATION);
        assertThat(awaiting.paymentId()).isEqualTo(32L);
        assertThat(awaiting.confirmedAt()).isNull();

        // Thanh toán online đang chờ không cần manager xác nhận nên vẫn là UNPAID.
        assertThat(byMember(page, 13L).status())
                .isEqualTo(CampaignContributionStatus.UNPAID);

        // Khoản đã hủy hiển thị UNPAID (giữ nguyên số tiền), payment đã hủy bị bỏ qua.
        CampaignMemberContributionResponse cancelledRow = byMember(page, 14L);
        assertThat(cancelledRow.status()).isEqualTo(CampaignContributionStatus.UNPAID);
        assertThat(cancelledRow.amount()).isEqualTo(80_000L);

        CampaignMemberContributionResponse noPaymentRow = byMember(page, 15L);
        assertThat(noPaymentRow.status()).isEqualTo(CampaignContributionStatus.UNPAID);
        assertThat(noPaymentRow.paymentId()).isNull();
    }

    @Test
    void members_withNoMembers_doesNotQueryContributionsOrPayments() {
        givenRequesterIsManager();
        when(campaignMemberRepository.findCampaignMembers(
                any(), any(), any(), any(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of()));

        Page<CampaignMemberContributionResponse> page = service.getCampaignMembers(
                MANAGER_ID, CAMPAIGN_ID, new CampaignMemberFilterRequest()
        );

        assertThat(page.getContent()).isEmpty();
        verifyNoInteractions(contributionRepository, paymentRepository);
    }

    @Test
    void members_passesTrimmedKeywordAndStatusFilterToTheQuery() {
        givenRequesterIsManager();
        when(campaignMemberRepository.findCampaignMembers(
                any(), any(), any(), any(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of()));

        CampaignMemberFilterRequest request = new CampaignMemberFilterRequest();
        request.setKeyword("  an  ");
        request.setStatus(CampaignContributionStatus.UNPAID);

        service.getCampaignMembers(MANAGER_ID, CAMPAIGN_ID, request);

        verify(campaignMemberRepository).findCampaignMembers(
                eq(CAMPAIGN_ID), eq(MembershipStatus.ACTIVE),
                eq("an"), eq("UNPAID"), any(Pageable.class)
        );
    }

    @Test
    void members_blankKeywordIsTreatedAsNoFilter() {
        givenRequesterIsManager();
        when(campaignMemberRepository.findCampaignMembers(
                any(), any(), any(), any(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of()));

        CampaignMemberFilterRequest request = new CampaignMemberFilterRequest();
        request.setKeyword("   ");

        service.getCampaignMembers(MANAGER_ID, CAMPAIGN_ID, request);

        verify(campaignMemberRepository).findCampaignMembers(
                eq(CAMPAIGN_ID), eq(MembershipStatus.ACTIVE),
                isNull(), isNull(), any(Pageable.class)
        );
    }

    @Test
    void members_managerCanSeeMembersOfADraftCampaign() {
        givenRequesterIsManager();
        campaign.setStatus(CampaignStatus.DRAFT);
        when(campaignMemberRepository.findCampaignMembers(
                any(), any(), any(), any(), any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of()));

        service.getCampaignMembers(
                MANAGER_ID, CAMPAIGN_ID, new CampaignMemberFilterRequest()
        );

        verify(accessPolicy, never()).requireActiveMembership(anyLong());
    }

    @Test
    void members_memberCannotSeeMembersOfADraftCampaign() {
        givenRequesterIsMember(JOINED_AT);
        campaign.setStatus(CampaignStatus.DRAFT);

        assertBusinessError(
                () -> service.getCampaignMembers(
                        MEMBER_ID, CAMPAIGN_ID, new CampaignMemberFilterRequest()
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(campaignMemberRepository);
    }

    @Test
    void members_memberCannotSeeCampaignThatEndedBeforeTheyJoined() {
        givenRequesterIsMember(JOINED_AT);
        campaign.setStatus(CampaignStatus.CLOSED);
        campaign.setUpdatedAt(JOINED_AT.minusDays(1));

        assertBusinessError(
                () -> service.getCampaignMembers(
                        MEMBER_ID, CAMPAIGN_ID, new CampaignMemberFilterRequest()
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(campaignMemberRepository);
    }

    @Test
    void members_unknownCampaign_isNotFound() {
        givenRequesterIsManager();
        when(contributionCampaignRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.getCampaignMembers(
                        MANAGER_ID, 999L, new CampaignMemberFilterRequest()
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
        );
    }
}