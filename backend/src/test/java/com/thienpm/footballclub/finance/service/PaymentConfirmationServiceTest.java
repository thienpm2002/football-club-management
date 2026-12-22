package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.Map;
import java.util.Optional;

import static com.thienpm.footballclub.finance.service.PaymentConfirmationService.Source;
import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PaymentConfirmationServiceTest {

    private static final String REFERENCE = "PAY-ABC";
    private static final String TX_ID = "TX-001";
    private static final Long PAYMENT_ID = 10L;
    private static final Long CONTRIBUTION_ID = 20L;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private ContributionRepository contributionRepository;

    @Mock
    private AuditRecordService auditRecordService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private FinanceAccessPolicy accessPolicy;

    @InjectMocks
    private PaymentConfirmationService service;

    @Captor
    private ArgumentCaptor<Map<String, Object>> auditDetails;

    private User contributor;
    private Contribution contribution;
    private Payment payment;

    @BeforeEach
    void setUp() {
        contributor = mock(User.class);
        when(contributor.getEmail()).thenReturn("member@club.test");

        ContributionCampaign campaign = new ContributionCampaign();
        campaign.setId(5L);
        campaign.setName("Quỹ tháng 12");
        campaign.setStatus(CampaignStatus.ACTIVE);

        contribution = new Contribution();
        contribution.setId(CONTRIBUTION_ID);
        contribution.setStatus(ContributionStatus.PENDING);
        contribution.setAmount(50_000L);
        contribution.setContributor(contributor);
        contribution.setCampaign(campaign);

        payment = new Payment();
        payment.setId(PAYMENT_ID);
        payment.setContribution(contribution);
        payment.setProvider("SEPAY");
        payment.setPaymentMethod(PaymentMethod.ONLINE_GATEWAY);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(50_000L);
        payment.setPaymentReference(REFERENCE);

        when(paymentRepository.findByPaymentReferenceForUpdate(REFERENCE))
                .thenReturn(Optional.of(payment));
        when(paymentRepository.findWithDetailsByIdForUpdate(PAYMENT_ID))
                .thenReturn(Optional.of(payment));
        when(contributionRepository.findWithDetailsByIdForUpdate(CONTRIBUTION_ID))
                .thenReturn(Optional.of(contribution));
    }

    // IPN thật của SePay gửi order_amount dạng "50000.00" và transaction_amount dạng "50000".
    private void confirmOnline() {
        service.confirmOnline(
                Source.IPN, REFERENCE, TX_ID,
                "50000.00", "VND", "CAPTURED",
                "50000", "VND", "APPROVED", "PAYMENT"
        );
    }

    private void confirmOnline(String orderAmount, String transactionAmount) {
        service.confirmOnline(
                Source.IPN, REFERENCE, TX_ID,
                orderAmount, "VND", "CAPTURED",
                transactionAmount, "VND", "APPROVED", "PAYMENT"
        );
    }

    // =====================================================
    // confirmOnline: luồng thành công
    // =====================================================

    @Test
    void confirmOnline_confirmsPendingPaymentAndContribution() {
        confirmOnline();

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(payment.getProviderTransactionId()).isEqualTo(TX_ID);
        assertThat(payment.getPaidAt()).isNotNull();
        assertThat(payment.getConfirmedAt()).isNotNull();
        assertThat(payment.getConfirmedBy()).isNull();

        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);
        assertThat(contribution.getConfirmedAt()).isNotNull();

        verify(auditRecordService).record(
                isNull(),
                eq(AuditAction.PAYMENT_ONLINE_CONFIRMED),
                eq(AuditTargetType.PAYMENT),
                eq(PAYMENT_ID),
                any(),
                isNull(),
                auditDetails.capture()
        );
        assertThat(auditDetails.getValue())
                .containsEntry("lateConfirmation", false)
                .containsEntry("source", "IPN")
                .containsEntry("providerTransactionId", TX_ID);

        verify(notificationService).createNotification(
                eq(contributor),
                isNull(),
                eq(NotificationType.PAYMENT_CONFIRMED),
                anyString(),
                anyString(),
                eq(NotificationResourceType.CONTRIBUTION),
                eq(CONTRIBUTION_ID)
        );
    }

    @Test
    void confirmOnline_fromScheduler_recordsSchedulerAsSource() {
        service.confirmOnline(
                Source.SCHEDULER, REFERENCE, TX_ID,
                "50000.00", "VND", "CAPTURED",
                "50000", "VND", "APPROVED", "PAYMENT"
        );

        verify(auditRecordService).record(
                any(), eq(AuditAction.PAYMENT_ONLINE_CONFIRMED), any(),
                any(), any(), any(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsEntry("source", "SCHEDULER");
    }

    // =====================================================
    // confirmOnline: idempotency
    // =====================================================

    @Test
    void confirmOnline_duplicateIpnWithSameTransactionId_isIgnored() {
        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setProviderTransactionId(TX_ID);

        confirmOnline();

        verifyNoInteractions(auditRecordService, notificationService);
        verifyNoInteractions(contributionRepository);
        assertThat(payment.getProviderTransactionId()).isEqualTo(TX_ID);
    }

    @Test
    void confirmOnline_succeededPaymentWithDifferentTransactionId_isIgnoredWithoutOverwriting() {
        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setProviderTransactionId("TX-OLD");

        confirmOnline();

        assertThat(payment.getProviderTransactionId()).isEqualTo("TX-OLD");
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        verifyNoInteractions(auditRecordService, notificationService);
    }

    @Test
    void confirmOnline_transactionIdUsedByAnotherPayment_isRejectedEvenIfPaymentAlreadySucceeded() {
        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setProviderTransactionId("TX-OLD");
        when(paymentRepository.existsByProviderTransactionIdAndIdNot(TX_ID, PAYMENT_ID))
                .thenReturn(true);

        assertBusinessError(
                this::confirmOnline,
                BusinessErrorCode.PAYMENT_PROVIDER_TRANSACTION_ALREADY_USED
        );

        verifyNoInteractions(auditRecordService, notificationService);
    }

    // =====================================================
    // confirmOnline: IPN muộn
    // =====================================================

    @Test
    void confirmOnline_latePaymentOnExpiredPayment_isRecovered() {
        payment.setStatus(PaymentStatus.EXPIRED);

        confirmOnline();

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);

        verify(auditRecordService).record(
                any(), eq(AuditAction.PAYMENT_ONLINE_CONFIRMED), any(),
                any(), any(), any(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsEntry("lateConfirmation", true);

        @SuppressWarnings("unchecked")
        Map<String, Object> paymentStatus =
                (Map<String, Object>) auditDetails.getValue().get("paymentStatus");

        assertThat(paymentStatus)
                .containsEntry("before", "EXPIRED")
                .containsEntry("after", "SUCCEEDED");

        verify(notificationService).createNotification(
                any(), any(), eq(NotificationType.PAYMENT_CONFIRMED),
                anyString(), anyString(), any(), any()
        );
    }

    @Test
    void confirmOnline_latePaymentOnCancelledPayment_isRecovered() {
        payment.setStatus(PaymentStatus.CANCELLED);

        confirmOnline();

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);
    }

    // =====================================================
    // confirmOnline: tiền đã nhận nhưng không phân bổ được
    // =====================================================

    @Test
    void confirmOnline_contributionAlreadyPaidByAnotherPayment_recordsUnallocated() {
        payment.setStatus(PaymentStatus.EXPIRED);
        contribution.setStatus(ContributionStatus.CONFIRMED);
        when(paymentRepository.existsByContribution_IdAndStatus(
                CONTRIBUTION_ID, PaymentStatus.SUCCEEDED
        )).thenReturn(true);

        confirmOnline();

        verifyUnallocated("CONTRIBUTION_ALREADY_PAID");
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);
        verifyNoInteractions(notificationService);
    }

    @Test
    void confirmOnline_contributionNoLongerPending_recordsUnallocated() {
        contribution.setStatus(ContributionStatus.CANCELLED);

        confirmOnline();

        verifyUnallocated("CONTRIBUTION_NOT_PENDING");
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CANCELLED);
        verifyNoInteractions(notificationService);
    }

    @Test
    void confirmOnline_amountDifferentFromPayment_recordsUnallocatedAndTouchesNothing() {
        confirmOnline("40000.00", "40000");

        verifyUnallocated("AMOUNT_MISMATCH");
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(payment.getProviderTransactionId()).isNull();
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.PENDING);
        verifyNoInteractions(notificationService, contributionRepository);
    }

    private void verifyUnallocated(String expectedReason) {
        verify(auditRecordService).record(
                isNull(),
                eq(AuditAction.PAYMENT_ONLINE_UNALLOCATED),
                eq(AuditTargetType.PAYMENT),
                eq(PAYMENT_ID),
                any(),
                eq(expectedReason),
                any()
        );
        verify(auditRecordService, never()).record(
                any(), eq(AuditAction.PAYMENT_ONLINE_CONFIRMED),
                any(), any(), any(), any(), any()
        );
    }

    // =====================================================
    // confirmOnline: dữ liệu và payment không hợp lệ
    // =====================================================

    @Test
    void confirmOnline_unknownPaymentReference_returnsSilently() {
        when(paymentRepository.findByPaymentReferenceForUpdate("PAY-UNKNOWN"))
                .thenReturn(Optional.empty());

        service.confirmOnline(
                Source.IPN, "PAY-UNKNOWN", TX_ID,
                "50000.00", "VND", "CAPTURED",
                "50000", "VND", "APPROVED", "PAYMENT"
        );

        verifyNoInteractions(auditRecordService, notificationService);
    }

    @Test
    void confirmOnline_paymentNotFromSepay_isRejected() {
        payment.setProvider("OTHER");

        assertBusinessError(
                this::confirmOnline,
                BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
        );
    }

    @Test
    void confirmOnline_cashPayment_isRejected() {
        payment.setPaymentMethod(PaymentMethod.CASH);

        assertBusinessError(
                this::confirmOnline,
                BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
        );
    }

    @ParameterizedTest(name = "order={0}, txStatus={1}, txType={2}, currency={3}/{4}")
    @CsvSource({
            "WAITING,  APPROVED, PAYMENT, VND, VND",
            "CAPTURED, DECLINED, PAYMENT, VND, VND",
            "CAPTURED, APPROVED, REFUND,  VND, VND",
            "CAPTURED, APPROVED, PAYMENT, USD, VND",
            "CAPTURED, APPROVED, PAYMENT, VND, USD"
    })
    void confirmOnline_notASuccessfulVndPayment_isRejectedWithoutTouchingDatabase(
            String orderStatus,
            String transactionStatus,
            String transactionType,
            String orderCurrency,
            String transactionCurrency
    ) {
        assertBusinessError(
                () -> service.confirmOnline(
                        Source.IPN, REFERENCE, TX_ID,
                        "50000.00", orderCurrency, orderStatus,
                        "50000", transactionCurrency, transactionStatus,
                        transactionType
                ),
                BusinessErrorCode.PAYMENT_IPN_INVALID
        );

        verifyNoInteractions(paymentRepository, contributionRepository);
    }

    @Test
    void confirmOnline_blankReference_isRejected() {
        assertBusinessError(
                () -> service.confirmOnline(
                        Source.IPN, "  ", TX_ID,
                        "50000.00", "VND", "CAPTURED",
                        "50000", "VND", "APPROVED", "PAYMENT"
                ),
                BusinessErrorCode.PAYMENT_IPN_INVALID
        );
    }

    @ParameterizedTest(name = "orderAmount={0}, transactionAmount={1}")
    @CsvSource({
            "abc,   abc",
            "0,     0",
            "-5000, -5000",
            "50000, 40000"
    })
    void confirmOnline_invalidAmounts_areRejected(
            String orderAmount,
            String transactionAmount
    ) {
        assertBusinessError(
                () -> confirmOnline(orderAmount, transactionAmount),
                BusinessErrorCode.PAYMENT_INVALID_AMOUNT
        );

        verifyNoInteractions(paymentRepository);
    }

    // =====================================================
    // confirmCash
    // =====================================================

    private User manager;

    private void givenCashPayment() {
        manager = mock(User.class);
        when(manager.getDisplayName()).thenReturn("Quản lý A");
        when(accessPolicy.requireManager(1L)).thenReturn(manager);

        payment.setProvider(null);
        payment.setPaymentMethod(PaymentMethod.CASH);
    }

    @Test
    void confirmCash_confirmsPendingCashPayment() {
        givenCashPayment();

        service.confirmCash(1L, PAYMENT_ID);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(payment.getConfirmedBy()).isSameAs(manager);
        assertThat(payment.getPaidAt()).isNotNull();
        assertThat(contribution.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.PAYMENT_CASH_CONFIRMED),
                eq(AuditTargetType.PAYMENT),
                eq(PAYMENT_ID),
                any(), any(), any()
        );
        verify(notificationService).createNotification(
                eq(contributor),
                eq(manager),
                eq(NotificationType.PAYMENT_CONFIRMED),
                anyString(), anyString(), any(), any()
        );
    }

    @Test
    void confirmCash_rejectsOnlinePayment() {
        givenCashPayment();
        payment.setPaymentMethod(PaymentMethod.ONLINE_GATEWAY);

        assertBusinessError(
                () -> service.confirmCash(1L, PAYMENT_ID),
                BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE
        );

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNoInteractions(auditRecordService, notificationService);
    }

    @Test
    void confirmCash_rejectsPaymentThatIsNotPending() {
        givenCashPayment();
        payment.setStatus(PaymentStatus.CANCELLED);

        assertBusinessError(
                () -> service.confirmCash(1L, PAYMENT_ID),
                BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE
        );
    }

    @Test
    void confirmCash_rejectsWhenContributionIsNoLongerPending() {
        givenCashPayment();
        contribution.setStatus(ContributionStatus.CANCELLED);

        assertBusinessError(
                () -> service.confirmCash(1L, PAYMENT_ID),
                BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE
        );

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNoInteractions(auditRecordService, notificationService);
    }

    @Test
    void confirmCash_rejectsNonManager_beforeReadingAnyData() {
        when(accessPolicy.requireManager(2L))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.confirmCash(2L, PAYMENT_ID),
                BusinessErrorCode.FORBIDDEN
        );

        verifyNoInteractions(paymentRepository, contributionRepository);
    }

    @Test
    void confirmCash_unknownPayment_isNotFound() {
        givenCashPayment();
        when(paymentRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.confirmCash(1L, 999L),
                BusinessErrorCode.PAYMENT_NOT_FOUND
        );
    }
}
