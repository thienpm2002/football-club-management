package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.dto.payment.CreatePaymentRequest;
import com.thienpm.footballclub.finance.dto.payment.CreatePaymentResponse;
import com.thienpm.footballclub.finance.dto.payment.SePayCheckoutData;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayOrderDetailResponse;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.finance.service.sepay.SePayCheckoutService;
import com.thienpm.footballclub.finance.service.sepay.SePayOrderApiClient;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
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
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PaymentServiceTest {

    private static final Long USER_ID = 1L;
    private static final Long CONTRIBUTION_ID = 20L;
    private static final Long OLD_PAYMENT_ID = 50L;
    private static final Long NEW_PAYMENT_ID = 100L;
    private static final String OLD_REFERENCE = "PAY-OLD";

    private static final SePayCheckoutData CHECKOUT = new SePayCheckoutData(
            "https://pay.sepay.test/checkout",
            Map.of("signature", "sig")
    );

    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private ContributionRepository contributionRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AuditRecordService auditRecordService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SePayCheckoutService sePayCheckoutService;
    @Mock
    private SePayOrderApiClient sePayOrderApiClient;
    @Mock
    private PaymentConfirmationService paymentConfirmationService;
    @Mock
    private AvatarUrlResolver avatarUrlResolver;
    @Mock
    private FinanceAccessPolicy accessPolicy;
    @Mock
    private SePayProperties sePayProperties;

    @InjectMocks
    private PaymentService service;

    @Captor
    private ArgumentCaptor<Map<String, Object>> auditDetails;

    private User contributor;
    private ContributionCampaign campaign;
    private Contribution contribution;

    @BeforeEach
    void setUp() {
        contributor = mock(User.class);
        when(contributor.getId()).thenReturn(USER_ID);
        when(contributor.getEmail()).thenReturn("member@club.test");
        when(contributor.getDisplayName()).thenReturn("Thành viên A");

        campaign = new ContributionCampaign();
        campaign.setId(5L);
        campaign.setName("Quỹ tháng 12");
        campaign.setStatus(CampaignStatus.ACTIVE);

        contribution = new Contribution();
        contribution.setId(CONTRIBUTION_ID);
        contribution.setStatus(ContributionStatus.PENDING);
        contribution.setAmount(50_000L);
        contribution.setContributor(contributor);
        contribution.setCampaign(campaign);

        when(contributionRepository.findWithDetailsByIdForUpdate(CONTRIBUTION_ID))
                .thenReturn(Optional.of(contribution));

        when(paymentRepository.saveAndFlush(any(Payment.class)))
                .thenAnswer(invocation -> {
                    Payment saved = invocation.getArgument(0);
                    saved.setId(NEW_PAYMENT_ID);
                    return saved;
                });

        when(sePayCheckoutService.createCheckoutData(
                anyLong(), anyLong(), anyString(), anyString()
        )).thenReturn(CHECKOUT);
    }

    private Payment savedPayment() {
        ArgumentCaptor<Payment> saved = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(saved.capture());
        return saved.getValue();
    }

    private void verifyNothingSaved() {
        verify(paymentRepository, never()).saveAndFlush(any());
    }

    // =====================================================
    // createPayment
    // =====================================================

    @Test
    void createPayment_online_createsPendingSepayPaymentWithCheckout() {
        CreatePaymentResponse response = service.createPayment(
                USER_ID, CONTRIBUTION_ID,
                new CreatePaymentRequest(PaymentMethod.ONLINE_GATEWAY)
        );

        Payment saved = savedPayment();
        assertThat(saved.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(saved.getPaymentMethod()).isEqualTo(PaymentMethod.ONLINE_GATEWAY);
        assertThat(saved.getProvider()).isEqualTo("SEPAY");
        assertThat(saved.getAmount()).isEqualTo(50_000L);
        assertThat(saved.getExpiresAt()).isNotNull();
        assertThat(saved.getPaymentReference())
                .startsWith("PAY-")
                .hasSize(4 + 32);

        assertThat(response.checkoutData()).isSameAs(CHECKOUT);
        assertThat(response.payment().status()).isEqualTo(PaymentStatus.PENDING);

        verify(sePayCheckoutService).createCheckoutData(
                eq(50_000L),
                eq(NEW_PAYMENT_ID),
                eq(saved.getPaymentReference()),
                eq("Dong gop CLB")
        );
        verify(auditRecordService).record(
                eq(contributor),
                eq(AuditAction.PAYMENT_CREATED),
                eq(AuditTargetType.PAYMENT),
                eq(NEW_PAYMENT_ID),
                any(), isNull(), any()
        );
        verifyNoInteractions(notificationService);
    }

    @Test
    void createPayment_cash_hasNoProviderNoExpiryNoCheckout_andNotifiesOtherManagers() {
        User otherManager = mock(User.class);
        when(otherManager.getId()).thenReturn(9L);
        // Người đang thanh toán cũng là manager: không tự gửi thông báo cho chính mình.
        when(userRepository.findAllByRole_Name("CLUB_MANAGER"))
                .thenReturn(List.of(contributor, otherManager));

        CreatePaymentResponse response = service.createPayment(
                USER_ID, CONTRIBUTION_ID,
                new CreatePaymentRequest(PaymentMethod.CASH)
        );

        Payment saved = savedPayment();
        assertThat(saved.getPaymentMethod()).isEqualTo(PaymentMethod.CASH);
        assertThat(saved.getProvider()).isNull();
        assertThat(saved.getExpiresAt()).isNull();

        assertThat(response.checkoutData()).isNull();
        verifyNoInteractions(sePayCheckoutService);

        verify(notificationService).createNotifications(
                argThat(recipients -> recipients.size() == 1
                        && recipients.contains(otherManager)),
                eq(contributor),
                eq(NotificationType.PAYMENT_CASH_PENDING),
                anyString(),
                anyString(),
                eq(NotificationResourceType.CONTRIBUTION_CAMPAIGN),
                eq(5L)
        );
    }

    @Test
    void createPayment_rejectsContributionOfAnotherUser() {
        User other = mock(User.class);
        when(other.getId()).thenReturn(2L);
        contribution.setContributor(other);

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.CASH)
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNothingSaved();
    }

    @Test
    void createPayment_rejectsContributionWithoutContributor_likeOpeningBalance() {
        contribution.setContributor(null);

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.CASH)
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNothingSaved();
    }

    @Test
    void createPayment_rejectsUnknownContribution() {
        when(contributionRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, 999L,
                        new CreatePaymentRequest(PaymentMethod.CASH)
                ),
                BusinessErrorCode.CONTRIBUTION_NOT_FOUND
        );
    }

    @Test
    void createPayment_rejectsContributionThatIsNotPending() {
        contribution.setStatus(ContributionStatus.CONFIRMED);

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.CASH)
                ),
                BusinessErrorCode.CONTRIBUTION_NOT_PENDING
        );
        verifyNothingSaved();
    }

    @Test
    void createPayment_rejectsWhenCampaignIsNotActive() {
        campaign.setStatus(CampaignStatus.CLOSED);

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.ONLINE_GATEWAY)
                ),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
        );
        verifyNothingSaved();
    }

    @Test
    void createPayment_rejectsWhenAPaymentIsAlreadyPending() {
        when(paymentRepository.existsByContribution_IdAndStatus(
                CONTRIBUTION_ID, PaymentStatus.PENDING
        )).thenReturn(true);

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.ONLINE_GATEWAY)
                ),
                BusinessErrorCode.PAYMENT_ALREADY_PENDING
        );
        verifyNothingSaved();
    }

    @Test
    void createPayment_rejectsWhenAlreadyPaid() {
        when(paymentRepository.existsByContribution_IdAndStatus(
                CONTRIBUTION_ID, PaymentStatus.SUCCEEDED
        )).thenReturn(true);

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.CASH)
                ),
                BusinessErrorCode.PAYMENT_ALREADY_SUCCEEDED
        );
        verifyNothingSaved();
    }

    @Test
    void createPayment_mapsConcurrentPendingInsertToAlreadyExists() {
        doThrow(new DataIntegrityViolationException(
                "Duplicate entry '20' for key 'uk_payments_one_pending'"
        )).when(paymentRepository).saveAndFlush(any(Payment.class));

        assertBusinessError(
                () -> service.createPayment(
                        USER_ID, CONTRIBUTION_ID,
                        new CreatePaymentRequest(PaymentMethod.ONLINE_GATEWAY)
                ),
                BusinessErrorCode.PAYMENT_ALREADY_EXISTS
        );
        verifyNoInteractions(sePayCheckoutService, auditRecordService);
    }

    @Test
    void createPayment_rethrowsOtherIntegrityViolations() {
        doThrow(new DataIntegrityViolationException("some other constraint"))
                .when(paymentRepository).saveAndFlush(any(Payment.class));

        assertThatThrownBy(() -> service.createPayment(
                USER_ID, CONTRIBUTION_ID,
                new CreatePaymentRequest(PaymentMethod.CASH)
        )).isInstanceOf(DataIntegrityViolationException.class);
    }

    // =====================================================
    // cancelPayment (hiện chỉ dành cho tiền mặt)
    // =====================================================

    private Payment payment(
            Long id,
            PaymentMethod method,
            PaymentStatus status,
            String provider,
            String reference
    ) {
        Payment payment = new Payment();
        payment.setId(id);
        payment.setContribution(contribution);
        payment.setPaymentMethod(method);
        payment.setStatus(status);
        payment.setProvider(provider);
        payment.setAmount(50_000L);
        payment.setPaymentReference(reference);

        when(paymentRepository.findWithDetailsByIdForUpdate(id))
                .thenReturn(Optional.of(payment));

        return payment;
    }

    @Test
    void cancelPayment_cancelsPendingCashPayment_andNotifiesOtherManagers() {
        Payment cash = payment(
                60L, PaymentMethod.CASH, PaymentStatus.PENDING, null, "PAY-CASH"
        );
        User otherManager = mock(User.class);
        when(otherManager.getId()).thenReturn(9L);
        when(userRepository.findAllByRole_Name("CLUB_MANAGER"))
                .thenReturn(List.of(contributor, otherManager));

        service.cancelPayment(USER_ID, 60L);

        assertThat(cash.getStatus()).isEqualTo(PaymentStatus.CANCELLED);
        verify(auditRecordService).record(
                eq(contributor),
                eq(AuditAction.PAYMENT_CANCELLED),
                eq(AuditTargetType.PAYMENT),
                eq(60L),
                any(), any(), any()
        );
        verify(notificationService).createNotifications(
                argThat(recipients -> recipients.size() == 1
                        && recipients.contains(otherManager)),
                eq(contributor),
                eq(NotificationType.PAYMENT_CASH_CANCELLED),
                anyString(), anyString(),
                eq(NotificationResourceType.CONTRIBUTION_CAMPAIGN),
                eq(5L)
        );
    }

    @Test
    void cancelPayment_rejectsOnlinePayment() {
        Payment online = payment(
                61L, PaymentMethod.ONLINE_GATEWAY, PaymentStatus.PENDING,
                "SEPAY", "PAY-ONL"
        );

        assertBusinessError(
                () -> service.cancelPayment(USER_ID, 61L),
                BusinessErrorCode.PAYMENT_NOT_CANCELLABLE
        );
        assertThat(online.getStatus()).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void cancelPayment_rejectsPaymentThatIsNotPending() {
        payment(62L, PaymentMethod.CASH, PaymentStatus.SUCCEEDED, null, "PAY-X");

        assertBusinessError(
                () -> service.cancelPayment(USER_ID, 62L),
                BusinessErrorCode.PAYMENT_NOT_CANCELLABLE
        );
    }

    @Test
    void cancelPayment_rejectsWhenContributionIsNoLongerPending() {
        payment(63L, PaymentMethod.CASH, PaymentStatus.PENDING, null, "PAY-X");
        contribution.setStatus(ContributionStatus.CONFIRMED);

        assertBusinessError(
                () -> service.cancelPayment(USER_ID, 63L),
                BusinessErrorCode.PAYMENT_NOT_CANCELLABLE
        );
    }

    @Test
    void cancelPayment_rejectsPaymentOfAnotherUser() {
        payment(64L, PaymentMethod.CASH, PaymentStatus.PENDING, null, "PAY-X");
        User other = mock(User.class);
        when(other.getId()).thenReturn(2L);
        contribution.setContributor(other);

        assertBusinessError(
                () -> service.cancelPayment(USER_ID, 64L),
                BusinessErrorCode.FORBIDDEN
        );
    }

    @Test
    void cancelPayment_unknownPayment_isNotFound() {
        when(paymentRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.cancelPayment(USER_ID, 999L),
                BusinessErrorCode.PAYMENT_NOT_FOUND
        );
    }

    // =====================================================
    // retryOnlinePayment
    // =====================================================

    private Payment oldOnlinePayment(PaymentStatus status) {
        return payment(
                OLD_PAYMENT_ID, PaymentMethod.ONLINE_GATEWAY, status,
                "SEPAY", OLD_REFERENCE
        );
    }

    private static SePayOrderDetailResponse.Transaction approvedPayment() {
        return new SePayOrderDetailResponse.Transaction(
                "TX-1", "PAYMENT", "50000", "VND", "APPROVED"
        );
    }

    private static SePayOrderDetailResponse.Data order(
            String reference,
            String status,
            List<SePayOrderDetailResponse.Transaction> transactions
    ) {
        return new SePayOrderDetailResponse.Data(
                reference, status, "50000.00", "VND", transactions
        );
    }

    private static SePayOrderDetailResponse.Data order(String status) {
        return order(OLD_REFERENCE, status, List.of());
    }

    private void givenOrder(SePayOrderDetailResponse.Data order) {
        when(sePayOrderApiClient.findOrderDetail(OLD_REFERENCE))
                .thenReturn(Optional.of(order));
    }

    private void verifyConfirmedFromRetry() {
        verify(paymentConfirmationService).confirmOnline(
                PaymentConfirmationService.Source.USER_RETRY,
                OLD_REFERENCE, "TX-1",
                "50000.00", "VND", "CAPTURED",
                "50000", "VND", "APPROVED", "PAYMENT"
        );
    }

    /** Payment mới được tạo, payment cũ bị thay thế. */
    private void assertReplacedByNewPayment(
            Payment old,
            CreatePaymentResponse response
    ) {
        Payment created = savedPayment();

        assertThat(old.getStatus()).isEqualTo(PaymentStatus.CANCELLED);
        assertThat(created.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(created.getPaymentMethod()).isEqualTo(PaymentMethod.ONLINE_GATEWAY);
        assertThat(created.getProvider()).isEqualTo("SEPAY");
        assertThat(created.getExpiresAt()).isNotNull();
        assertThat(created.getPaymentReference())
                .startsWith("PAY-")
                .isNotEqualTo(OLD_REFERENCE);

        assertThat(response.checkoutData()).isSameAs(CHECKOUT);
        assertThat(response.payment().id()).isEqualTo(NEW_PAYMENT_ID);

        verify(auditRecordService).record(
                eq(contributor),
                eq(AuditAction.PAYMENT_CANCELLED),
                eq(AuditTargetType.PAYMENT),
                eq(OLD_PAYMENT_ID),
                any(),
                eq("Thay thế bằng Payment Attempt mới."),
                any()
        );
        verify(auditRecordService).record(
                eq(contributor),
                eq(AuditAction.PAYMENT_CREATED),
                eq(AuditTargetType.PAYMENT),
                eq(NEW_PAYMENT_ID),
                any(), isNull(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue())
                .containsEntry("retryOfPaymentId", OLD_PAYMENT_ID);
    }

    // ----- chặn sớm -----

    @Test
    void retry_succeededPayment_returnsItWithoutCallingSePayOrCreatingNewOne() {
        Payment succeeded = oldOnlinePayment(PaymentStatus.SUCCEEDED);

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        assertThat(response.checkoutData()).isNull();
        assertThat(response.payment().status()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(succeeded.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        verifyNoInteractions(sePayOrderApiClient);
        verifyNothingSaved();
    }

    @Test
    void retry_rejectsPaymentOfAnotherUser() {
        oldOnlinePayment(PaymentStatus.PENDING);
        User other = mock(User.class);
        when(other.getId()).thenReturn(2L);
        contribution.setContributor(other);

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(sePayOrderApiClient);
    }

    @Test
    void retry_rejectsCashPayment() {
        payment(
                OLD_PAYMENT_ID, PaymentMethod.CASH, PaymentStatus.PENDING,
                null, OLD_REFERENCE
        );

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
        );
    }

    @Test
    void retry_rejectsWhenContributionIsNoLongerPending() {
        oldOnlinePayment(PaymentStatus.PENDING);
        contribution.setStatus(ContributionStatus.CONFIRMED);

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.CONTRIBUTION_NOT_PENDING
        );
        verifyNoInteractions(sePayOrderApiClient);
    }

    @Test
    void retry_unknownPayment_isNotFound() {
        when(paymentRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, 999L),
                BusinessErrorCode.PAYMENT_NOT_FOUND
        );
    }

    // ----- đơn đã thanh toán: xác nhận chứ không tạo payment mới -----

    @Test
    void retry_capturedOrder_confirmsOldPaymentInsteadOfCreatingNewOne() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order(OLD_REFERENCE, "CAPTURED", List.of(approvedPayment())));

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        verifyConfirmedFromRetry();
        assertThat(response.checkoutData()).isNull();
        assertThat(response.payment().id()).isEqualTo(OLD_PAYMENT_ID);
        assertThat(old.getStatus()).isNotEqualTo(PaymentStatus.CANCELLED);
        verifyNothingSaved();
        verify(sePayOrderApiClient, never()).cancelOrder(anyString());
    }

    @Test
    void retry_capturedOrderWithoutApprovedTransaction_cannotBeConfirmed() {
        oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order(OLD_REFERENCE, "CAPTURED", List.of()));

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE
        );
        verifyNoInteractions(paymentConfirmationService);
        verifyNothingSaved();
    }

    // ----- đơn đã hủy hoặc không tồn tại: thay payment cũ bằng payment mới -----

    @Test
    void retry_cancelledOrder_replacesOldPaymentWithoutCallingCancelApi() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order("CANCELLED"));

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        assertReplacedByNewPayment(old, response);
        verify(sePayOrderApiClient, never()).cancelOrder(anyString());
    }

    @Test
    void retry_orderNeverCreatedAtSePay_replacesOldPayment() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        when(sePayOrderApiClient.findOrderDetail(OLD_REFERENCE))
                .thenReturn(Optional.empty());

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        assertReplacedByNewPayment(old, response);
    }

    @Test
    void retry_alreadyExpiredPayment_isNotCancelledAgain() {
        oldOnlinePayment(PaymentStatus.EXPIRED);
        givenOrder(order("CANCELLED"));

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        assertThat(response.checkoutData()).isSameAs(CHECKOUT);
        verify(auditRecordService, never()).record(
                any(), eq(AuditAction.PAYMENT_CANCELLED), any(),
                any(), any(), any(), any()
        );
        verify(auditRecordService).record(
                any(), eq(AuditAction.PAYMENT_CREATED), any(),
                eq(NEW_PAYMENT_ID), any(), any(), any()
        );
    }

    // ----- đơn đang chờ: phải hủy được rồi mới tạo mới -----

    @Test
    void retry_waitingOrder_isCancelledAtSePayThenReplaced() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        when(sePayOrderApiClient.findOrderDetail(OLD_REFERENCE)).thenReturn(
                Optional.of(order("AUTHENTICATION_NOT_NEEDED")),
                Optional.of(order("CANCELLED"))
        );

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        verify(sePayOrderApiClient).cancelOrder(OLD_REFERENCE);
        assertReplacedByNewPayment(old, response);
    }

    @Test
    void retry_cancelCallFailsButOrderIsVerifiedCancelled_stillReplaces() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        when(sePayOrderApiClient.findOrderDetail(OLD_REFERENCE)).thenReturn(
                Optional.of(order("AUTHENTICATION_NOT_NEEDED")),
                Optional.of(order("CANCELLED"))
        );
        doThrow(new RestClientException("timeout"))
                .when(sePayOrderApiClient).cancelOrder(OLD_REFERENCE);

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        assertReplacedByNewPayment(old, response);
    }

    @Test
    void retry_memberPaidWhileCancelling_confirmsInsteadOfReplacing() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        when(sePayOrderApiClient.findOrderDetail(OLD_REFERENCE)).thenReturn(
                Optional.of(order("AUTHENTICATION_NOT_NEEDED")),
                Optional.of(order(
                        OLD_REFERENCE, "CAPTURED", List.of(approvedPayment())
                ))
        );

        CreatePaymentResponse response =
                service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID);

        verifyConfirmedFromRetry();
        assertThat(response.checkoutData()).isNull();
        assertThat(old.getStatus()).isNotEqualTo(PaymentStatus.CANCELLED);
        verifyNothingSaved();
    }

    @Test
    void retry_orderCannotBeCancelled_keepsOldPaymentAndCreatesNothing() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        // Cả hai lần hỏi đều thấy đơn còn chờ => QR cũ vẫn trả được, không được tạo payment mới.
        when(sePayOrderApiClient.findOrderDetail(OLD_REFERENCE))
                .thenReturn(Optional.of(order("AUTHENTICATION_NOT_NEEDED")));
        doThrow(new RestClientException("timeout"))
                .when(sePayOrderApiClient).cancelOrder(OLD_REFERENCE);

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_RETRY_NOT_POSSIBLE
        );

        assertThat(old.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNothingSaved();
        verifyNoInteractions(sePayCheckoutService);
    }

    @Test
    void retry_unsupportedOrderStatus_isRejectedWithoutCancelling() {
        oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order("PROCESSING"));

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_RETRY_NOT_POSSIBLE
        );
        verify(sePayOrderApiClient, never()).cancelOrder(anyString());
        verifyNothingSaved();
    }

    @Test
    void retry_orderWithDifferentInvoiceNumber_isRejected() {
        oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order("PAY-SOMEONE-ELSE", "CANCELLED", List.of()));

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
        );
        verifyNothingSaved();
    }

    // ----- sau khi dọn payment cũ -----

    @Test
    void retry_rejectsWhenCampaignIsNoLongerActive_andLeavesOldPaymentUntouched() {
        Payment old = oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order("CANCELLED"));
        campaign.setStatus(CampaignStatus.CLOSED);

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
        );

        assertThat(old.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNothingSaved();
    }

    @Test
    void retry_rejectsWhenAnotherPaymentIsStillPending() {
        oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order("CANCELLED"));
        when(paymentRepository.existsByContribution_IdAndStatus(
                CONTRIBUTION_ID, PaymentStatus.PENDING
        )).thenReturn(true);

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_ALREADY_PENDING
        );
        verifyNothingSaved();
    }

    @Test
    void retry_mapsConcurrentInsertToAlreadyExists() {
        oldOnlinePayment(PaymentStatus.PENDING);
        givenOrder(order("CANCELLED"));
        doThrow(new DataIntegrityViolationException(
                "Duplicate entry for key 'uk_payments_one_pending'"
        )).when(paymentRepository).saveAndFlush(any(Payment.class));

        assertBusinessError(
                () -> service.retryOnlinePayment(USER_ID, OLD_PAYMENT_ID),
                BusinessErrorCode.PAYMENT_ALREADY_EXISTS
        );
        verifyNoInteractions(sePayCheckoutService);
    }
}
