package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.dto.contribution.CancelContributionRequest;
import com.thienpm.footballclub.finance.dto.contribution.ContributionResponse;
import com.thienpm.footballclub.finance.dto.contribution.CreateContributionRequest;
import com.thienpm.footballclub.finance.dto.contribution.UpdateContributionRequest;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.campaign.CampaignType;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import com.thienpm.footballclub.finance.repository.ContributionCampaignRepository;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.user.entity.User;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.dao.DataIntegrityViolationException;

import java.sql.SQLException;
import java.util.Map;
import java.util.Optional;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ContributionServiceTest {

    private static final Long USER_ID = 1L;
    private static final Long CAMPAIGN_ID = 5L;
    private static final Long CONTRIBUTION_ID = 20L;

    @Mock
    private ContributionRepository contributionRepository;

    @Mock
    private ContributionCampaignRepository contributionCampaignRepository;

    @Mock
    private AuditRecordService auditRecordService;

    @Mock
    private PaymentService paymentService;

    @Mock
    private FinanceAccessPolicy accessPolicy;

    @InjectMocks
    private ContributionService service;

    @Captor
    private ArgumentCaptor<Map<String, Object>> auditDetails;

    private User member;
    private ContributionCampaign campaign;
    private Contribution contribution;

    @BeforeEach
    void setUp() {
        member = mock(User.class);
        when(member.getId()).thenReturn(USER_ID);
        when(member.getEmail()).thenReturn("member@club.test");
        when(accessPolicy.requireActiveMember(USER_ID)).thenReturn(member);

        campaign = new ContributionCampaign();
        campaign.setId(CAMPAIGN_ID);
        campaign.setName("Quỹ tháng 12");
        campaign.setStatus(CampaignStatus.ACTIVE);
        campaign.setCampaignType(CampaignType.MONTHLY);

        contribution = new Contribution();
        contribution.setId(CONTRIBUTION_ID);
        contribution.setCampaign(campaign);
        contribution.setContributor(member);
        contribution.setContributionType(ContributionType.NORMAL);
        contribution.setAmount(50_000L);
        contribution.setStatus(ContributionStatus.PENDING);

        when(contributionCampaignRepository.findById(CAMPAIGN_ID))
                .thenReturn(Optional.of(campaign));
        when(contributionRepository.findWithDetailsByIdForUpdate(CONTRIBUTION_ID))
                .thenReturn(Optional.of(contribution));
        when(contributionRepository.findWithDetailsById(CONTRIBUTION_ID))
                .thenReturn(Optional.of(contribution));
        when(contributionRepository.saveAndFlush(any(Contribution.class)))
                .thenAnswer(invocation -> {
                    Contribution saved = invocation.getArgument(0);
                    saved.setId(21L);
                    return saved;
                });
    }

    private void assertAuditAction(AuditAction action) {
        verify(auditRecordService).record(
                eq(member),
                eq(action),
                eq(AuditTargetType.CONTRIBUTION),
                any(), any(), any(), any()
        );
    }

    private User otherUser() {
        User other = mock(User.class);
        when(other.getId()).thenReturn(2L);
        return other;
    }

    // =====================================================
    // createContribution
    // =====================================================

    @Test
    void createContribution_createsPendingNormalContributionOwnedByMember() {
        ContributionResponse response = service.createContribution(
                USER_ID,
                new CreateContributionRequest(CAMPAIGN_ID, 100_000L, "  Đóng quỹ  ")
        );

        ArgumentCaptor<Contribution> saved =
                ArgumentCaptor.forClass(Contribution.class);
        verify(contributionRepository).saveAndFlush(saved.capture());

        Contribution created = saved.getValue();
        assertThat(created.getContributionType()).isEqualTo(ContributionType.NORMAL);
        assertThat(created.getStatus()).isEqualTo(ContributionStatus.PENDING);
        assertThat(created.getAmount()).isEqualTo(100_000L);
        assertThat(created.getNote()).isEqualTo("Đóng quỹ");
        assertThat(created.getContributor()).isSameAs(member);
        assertThat(created.getCreatedBy()).isSameAs(member);
        assertThat(created.getCampaign()).isSameAs(campaign);

        assertThat(response.campaignName()).isEqualTo("Quỹ tháng 12");
        assertThat(response.status()).isEqualTo(ContributionStatus.PENDING);

        verify(auditRecordService).record(
                eq(member), eq(AuditAction.CONTRIBUTION_CREATED),
                eq(AuditTargetType.CONTRIBUTION),
                any(), any(), isNull(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue())
                .containsEntry("amount", 100_000L)
                .containsEntry("note", "Đóng quỹ")
                .containsEntry("campaignType", "MONTHLY");
    }

    @Test
    void createContribution_blankNoteIsStoredAsNull() {
        service.createContribution(
                USER_ID, new CreateContributionRequest(CAMPAIGN_ID, 100_000L, "   ")
        );

        ArgumentCaptor<Contribution> saved =
                ArgumentCaptor.forClass(Contribution.class);
        verify(contributionRepository).saveAndFlush(saved.capture());

        assertThat(saved.getValue().getNote()).isNull();
    }

    @Test
    void createContribution_rejectsUnknownCampaign() {
        when(contributionCampaignRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.createContribution(
                        USER_ID, new CreateContributionRequest(99L, 100_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
        );
        verify(contributionRepository, never()).saveAndFlush(any());
    }

    @Test
    void createContribution_rejectsCampaignThatIsNotActive() {
        campaign.setStatus(CampaignStatus.CLOSED);

        assertBusinessError(
                () -> service.createContribution(
                        USER_ID, new CreateContributionRequest(CAMPAIGN_ID, 100_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
        );
        verify(contributionRepository, never()).saveAndFlush(any());
    }

    @Test
    void createContribution_rejectsNonMember() {
        when(accessPolicy.requireActiveMember(2L))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.createContribution(
                        2L, new CreateContributionRequest(CAMPAIGN_ID, 100_000L, null)
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(contributionRepository, contributionCampaignRepository);
    }

    @Test
    void createContribution_duplicateForSameCampaign_mapsToAlreadyExists() {
        doThrow(new DataIntegrityViolationException(
                "Duplicate entry for key 'uk_contribution_campaign_contributor'"
        )).when(contributionRepository).saveAndFlush(any(Contribution.class));

        assertBusinessError(
                () -> service.createContribution(
                        USER_ID, new CreateContributionRequest(CAMPAIGN_ID, 100_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_ALREADY_EXISTS
        );
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void createContribution_duplicateDetectedThroughHibernateConstraintName() {
        ConstraintViolationException cause = new ConstraintViolationException(
                "duplicate", new SQLException("dup"),
                "uk_contribution_campaign_contributor"
        );
        doThrow(new DataIntegrityViolationException("could not execute", cause))
                .when(contributionRepository).saveAndFlush(any(Contribution.class));

        assertBusinessError(
                () -> service.createContribution(
                        USER_ID, new CreateContributionRequest(CAMPAIGN_ID, 100_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_ALREADY_EXISTS
        );
    }

    @Test
    void createContribution_rethrowsOtherIntegrityViolations() {
        doThrow(new DataIntegrityViolationException("some other constraint"))
                .when(contributionRepository).saveAndFlush(any(Contribution.class));

        assertThatThrownBy(() -> service.createContribution(
                USER_ID, new CreateContributionRequest(CAMPAIGN_ID, 100_000L, null)
        )).isInstanceOf(DataIntegrityViolationException.class);
    }

    // =====================================================
    // getContributionDetail: chỉ chủ khoản đóng được xem
    // =====================================================

    @Test
    void getContributionDetail_returnsOwnContribution() {
        assertThat(service.getContributionDetail(USER_ID, CONTRIBUTION_ID).id())
                .isEqualTo(CONTRIBUTION_ID);
    }

    @Test
    void getContributionDetail_rejectsContributionOfAnotherMember() {
        contribution.setContributor(otherUser());

        assertBusinessError(
                () -> service.getContributionDetail(USER_ID, CONTRIBUTION_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @Test
    void getContributionDetail_rejectsContributionWithoutContributor() {
        contribution.setContributor(null);

        assertBusinessError(
                () -> service.getContributionDetail(USER_ID, CONTRIBUTION_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }

    // =====================================================
    // updateContribution
    // =====================================================

    @Test
    void updateContribution_changesAmountAndNote_andAuditsBoth() {
        ContributionResponse response = service.updateContribution(
                USER_ID, CONTRIBUTION_ID,
                new UpdateContributionRequest(200_000L, "  Sửa ghi chú  ")
        );

        assertThat(contribution.getAmount()).isEqualTo(200_000L);
        assertThat(contribution.getNote()).isEqualTo("Sửa ghi chú");
        assertThat(response.amount()).isEqualTo(200_000L);

        verify(auditRecordService).record(
                eq(member), eq(AuditAction.CONTRIBUTION_UPDATED),
                eq(AuditTargetType.CONTRIBUTION),
                any(), any(), isNull(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsOnlyKeys("amount", "note");
    }

    @Test
    void updateContribution_changingOnlyNote_isAllowedEvenWithPendingPayment() {
        when(paymentService.hasPendingPayment(CONTRIBUTION_ID)).thenReturn(true);

        service.updateContribution(
                USER_ID, CONTRIBUTION_ID,
                new UpdateContributionRequest(50_000L, "Ghi chú mới")
        );

        assertThat(contribution.getNote()).isEqualTo("Ghi chú mới");
        assertThat(contribution.getAmount()).isEqualTo(50_000L);

        verify(auditRecordService).record(
                any(), eq(AuditAction.CONTRIBUTION_UPDATED), any(),
                any(), any(), any(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsOnlyKeys("note");
    }

    @Test
    void updateContribution_changingAmountIsBlocked_whileAPaymentIsPending() {
        when(paymentService.hasPendingPayment(CONTRIBUTION_ID)).thenReturn(true);

        assertBusinessError(
                () -> service.updateContribution(
                        USER_ID, CONTRIBUTION_ID,
                        new UpdateContributionRequest(200_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_HAS_PENDING_PAYMENT
        );

        assertThat(contribution.getAmount()).isEqualTo(50_000L);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void updateContribution_withNoRealChange_doesNothing() {
        // note null và note toàn khoảng trắng đều được coi là "không có ghi chú".
        service.updateContribution(
                USER_ID, CONTRIBUTION_ID,
                new UpdateContributionRequest(50_000L, "   ")
        );

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void updateContribution_rejectsContributionOfAnotherMember() {
        contribution.setContributor(otherUser());

        assertBusinessError(
                () -> service.updateContribution(
                        USER_ID, CONTRIBUTION_ID,
                        new UpdateContributionRequest(200_000L, null)
                ),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @Test
    void updateContribution_rejectsContributionWithoutContributor() {
        contribution.setContributor(null);

        assertBusinessError(
                () -> service.updateContribution(
                        USER_ID, CONTRIBUTION_ID,
                        new UpdateContributionRequest(200_000L, null)
                ),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @Test
    void updateContribution_rejectsContributionThatIsNotPending() {
        contribution.setStatus(ContributionStatus.CONFIRMED);

        assertBusinessError(
                () -> service.updateContribution(
                        USER_ID, CONTRIBUTION_ID,
                        new UpdateContributionRequest(200_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_NOT_PENDING
        );
        assertThat(contribution.getAmount()).isEqualTo(50_000L);
    }

    @Test
    void updateContribution_rejectsWhenCampaignIsNotActive() {
        campaign.setStatus(CampaignStatus.CLOSED);

        assertBusinessError(
                () -> service.updateContribution(
                        USER_ID, CONTRIBUTION_ID,
                        new UpdateContributionRequest(200_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
        );
    }

    @Test
    void updateContribution_unknownContribution_isNotFound() {
        when(contributionRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.updateContribution(
                        USER_ID, 999L, new UpdateContributionRequest(200_000L, null)
                ),
                BusinessErrorCode.CONTRIBUTION_NOT_FOUND
        );
    }

    // =====================================================
    // cancelContribution
    // =====================================================

    @Test
    void cancelContribution_marksCancelledWithReason() {
        service.cancelContribution(
                USER_ID, CONTRIBUTION_ID, new CancelContributionRequest("Đổi ý")
        );

        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CANCELLED);
        assertThat(contribution.getCancellationReason()).isEqualTo("Đổi ý");

        verify(auditRecordService).record(
                eq(member), eq(AuditAction.CONTRIBUTION_CANCELLED),
                eq(AuditTargetType.CONTRIBUTION),
                any(), any(), eq("Đổi ý"), any()
        );
    }

    @Test
    void cancelContribution_worksWithoutARequestBody() {
        service.cancelContribution(USER_ID, CONTRIBUTION_ID, null);

        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CANCELLED);
        assertThat(contribution.getCancellationReason()).isNull();
    }

    @Test
    void cancelContribution_isBlocked_whileAPaymentIsPending() {
        when(paymentService.hasPendingPayment(CONTRIBUTION_ID)).thenReturn(true);

        assertBusinessError(
                () -> service.cancelContribution(USER_ID, CONTRIBUTION_ID, null),
                BusinessErrorCode.CONTRIBUTION_HAS_PENDING_PAYMENT
        );

        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.PENDING);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void cancelContribution_rejectsContributionThatIsNotPending() {
        contribution.setStatus(ContributionStatus.CONFIRMED);

        assertBusinessError(
                () -> service.cancelContribution(USER_ID, CONTRIBUTION_ID, null),
                BusinessErrorCode.CONTRIBUTION_NOT_CANCELLABLE
        );
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);
    }

    @Test
    void cancelContribution_rejectsContributionOfAnotherMember() {
        contribution.setContributor(otherUser());

        assertBusinessError(
                () -> service.cancelContribution(USER_ID, CONTRIBUTION_ID, null),
                BusinessErrorCode.FORBIDDEN
        );
    }

    // =====================================================
    // reOpenContribution
    // =====================================================

    @Test
    void reOpenContribution_restoresCancelledContributionToPending() {
        contribution.setStatus(ContributionStatus.CANCELLED);
        contribution.setCancellationReason("Đổi ý");

        service.reOpenContribution(USER_ID, CONTRIBUTION_ID);

        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.PENDING);
        assertThat(contribution.getCancellationReason()).isNull();
        assertAuditAction(AuditAction.CONTRIBUTION_REOPENED);
    }

    @Test
    void reOpenContribution_rejectsContributionThatIsNotCancelled() {
        assertBusinessError(
                () -> service.reOpenContribution(USER_ID, CONTRIBUTION_ID),
                BusinessErrorCode.CONTRIBUTION_NOT_REOPENABLE
        );
    }

    @Test
    void reOpenContribution_rejectsWhenCampaignIsNoLongerActive() {
        contribution.setStatus(ContributionStatus.CANCELLED);
        campaign.setStatus(CampaignStatus.CLOSED);

        assertBusinessError(
                () -> service.reOpenContribution(USER_ID, CONTRIBUTION_ID),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
        );
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CANCELLED);
    }

    @Test
    void reOpenContribution_rejectsContributionOfAnotherMember() {
        contribution.setStatus(ContributionStatus.CANCELLED);
        contribution.setContributor(otherUser());

        assertBusinessError(
                () -> service.reOpenContribution(USER_ID, CONTRIBUTION_ID),
                BusinessErrorCode.FORBIDDEN
        );
    }
}