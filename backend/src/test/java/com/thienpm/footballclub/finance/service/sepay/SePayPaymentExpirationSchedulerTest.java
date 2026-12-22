package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.finance.dto.payment.sepay.SePayOrderDetailResponse;
import com.thienpm.footballclub.finance.repository.ExpiredPaymentCandidate;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.finance.service.PaymentConfirmationService;
import com.thienpm.footballclub.finance.service.PaymentExpirationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.web.client.RestClientException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SePayPaymentExpirationSchedulerTest {

    private static final String REF = "PAY-ABC";

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private SePayOrderApiClient sePayOrderApiClient;

    @Mock
    private PaymentConfirmationService paymentConfirmationService;

    @Mock
    private PaymentExpirationService paymentExpirationService;

    @InjectMocks
    private SePayPaymentExpirationScheduler scheduler;

    // ===== helper =====

    private static ExpiredPaymentCandidate candidate(String reference) {
        return new ExpiredPaymentCandidate() {
            @Override
            public Long getId() {
                return 10L;
            }

            @Override
            public String getPaymentReference() {
                return reference;
            }

            @Override
            public Long getAmount() {
                return 50_000L;
            }
        };
    }

    private static SePayOrderDetailResponse.Transaction transaction(
            String id,
            String type,
            String amount,
            String currency,
            String status
    ) {
        return new SePayOrderDetailResponse.Transaction(
                id, type, amount, currency, status
        );
    }

    private static SePayOrderDetailResponse.Transaction approvedPayment() {
        return transaction("TX-1", "PAYMENT", "50000", "VND", "APPROVED");
    }

    private static SePayOrderDetailResponse.Data order(
            String reference,
            String status,
            String amount,
            String currency,
            List<SePayOrderDetailResponse.Transaction> transactions
    ) {
        return new SePayOrderDetailResponse.Data(
                reference, status, amount, currency, transactions
        );
    }

    private static SePayOrderDetailResponse.Data order(String status) {
        return order(REF, status, "50000.00", "VND", List.of());
    }

    private void givenOverdue(String... references) {
        List<ExpiredPaymentCandidate> candidates = java.util.Arrays
                .stream(references)
                .map(SePayPaymentExpirationSchedulerTest::candidate)
                .toList();

        when(paymentRepository.findExpiredOnlinePayments(any(LocalDateTime.class)))
                .thenReturn(candidates);
    }

    private void givenOrder(SePayOrderDetailResponse.Data order) {
        when(sePayOrderApiClient.findOrderDetail(REF))
                .thenReturn(Optional.of(order));
    }

    private void verifyNotExpiredAndNotConfirmed() {
        verify(paymentExpirationService, never()).expireIfPending(anyString());
        verifyNoInteractions(paymentConfirmationService);
    }

    // ===== không có gì để xử lý =====

    @Test
    void noOverduePayments_doesNotCallSePay() {
        when(paymentRepository.findExpiredOnlinePayments(any(LocalDateTime.class)))
                .thenReturn(List.of());

        scheduler.processExpiredPayments();

        verifyNoInteractions(
                sePayOrderApiClient,
                paymentConfirmationService,
                paymentExpirationService
        );
    }

    // ===== đơn đã đóng phía SePay =====

    @Test
    void orderNotFoundAtSePay_expiresPayment() {
        givenOverdue(REF);
        when(sePayOrderApiClient.findOrderDetail(REF))
                .thenReturn(Optional.empty());

        scheduler.processExpiredPayments();

        verify(paymentExpirationService).expireIfPending(REF);
        verifyNoInteractions(paymentConfirmationService);
    }

    @Test
    void cancelledOrder_expiresPaymentWithoutCallingCancelApi() {
        givenOverdue(REF);
        givenOrder(order("CANCELLED"));

        scheduler.processExpiredPayments();

        verify(paymentExpirationService).expireIfPending(REF);
        verify(sePayOrderApiClient, never()).cancelOrder(anyString());
    }

    // ===== đơn còn chờ: hủy rồi mới hết hạn =====

    @Test
    void waitingOrder_isCancelledAtSePayBeforePaymentExpires() {
        givenOverdue(REF);
        givenOrder(order("AUTHENTICATION_NOT_NEEDED"));

        scheduler.processExpiredPayments();

        InOrder inOrder = inOrder(sePayOrderApiClient, paymentExpirationService);
        inOrder.verify(sePayOrderApiClient).cancelOrder(REF);
        inOrder.verify(paymentExpirationService).expireIfPending(REF);
        verifyNoInteractions(paymentConfirmationService);
    }

    @Test
    void waitingOrder_cancelFailsButOrderIsNowCancelled_expiresPayment() {
        givenOverdue(REF);
        when(sePayOrderApiClient.findOrderDetail(REF)).thenReturn(
                Optional.of(order("AUTHENTICATION_NOT_NEEDED")),
                Optional.of(order("CANCELLED"))
        );
        doThrow(new RestClientException("timeout"))
                .when(sePayOrderApiClient).cancelOrder(REF);

        scheduler.processExpiredPayments();

        verify(paymentExpirationService).expireIfPending(REF);
    }

    @Test
    void waitingOrder_cancelFailsBecauseMemberJustPaid_confirmsInsteadOfExpiring() {
        givenOverdue(REF);
        when(sePayOrderApiClient.findOrderDetail(REF)).thenReturn(
                Optional.of(order("AUTHENTICATION_NOT_NEEDED")),
                Optional.of(order(
                        REF, "CAPTURED", "50000.00", "VND",
                        List.of(approvedPayment())
                ))
        );
        doThrow(new RestClientException("already captured"))
                .when(sePayOrderApiClient).cancelOrder(REF);

        scheduler.processExpiredPayments();

        verify(paymentConfirmationService).confirmOnline(
                PaymentConfirmationService.Source.SCHEDULER,
                REF, "TX-1",
                "50000.00", "VND", "CAPTURED",
                "50000", "VND", "APPROVED", "PAYMENT"
        );
        verify(paymentExpirationService, never()).expireIfPending(anyString());
    }

    @Test
    void waitingOrder_cancelFailsAndOrderStillWaiting_keepsPaymentPending() {
        givenOverdue(REF);
        when(sePayOrderApiClient.findOrderDetail(REF))
                .thenReturn(Optional.of(order("AUTHENTICATION_NOT_NEEDED")));
        doThrow(new RestClientException("timeout"))
                .when(sePayOrderApiClient).cancelOrder(REF);

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
    }

    @Test
    void waitingOrder_cancelFailsAndOrderVanished_expiresPayment() {
        givenOverdue(REF);
        when(sePayOrderApiClient.findOrderDetail(REF)).thenReturn(
                Optional.of(order("AUTHENTICATION_NOT_NEEDED")),
                Optional.empty()
        );
        doThrow(new RestClientException("timeout"))
                .when(sePayOrderApiClient).cancelOrder(REF);

        scheduler.processExpiredPayments();

        verify(paymentExpirationService).expireIfPending(REF);
    }

    // ===== đơn đã thanh toán (IPN bị mất) =====

    @Test
    void capturedOrder_confirmsPaymentWithSchedulerSource_andNeverExpiresIt() {
        givenOverdue(REF);
        givenOrder(order(
                REF, "CAPTURED", "50000.00", "VND",
                List.of(approvedPayment())
        ));

        scheduler.processExpiredPayments();

        verify(paymentConfirmationService).confirmOnline(
                PaymentConfirmationService.Source.SCHEDULER,
                REF, "TX-1",
                "50000.00", "VND", "CAPTURED",
                "50000", "VND", "APPROVED", "PAYMENT"
        );
        verify(paymentExpirationService, never()).expireIfPending(anyString());
        verify(sePayOrderApiClient, never()).cancelOrder(anyString());
    }

    @Test
    void capturedOrder_withDifferentAmount_isNotConfirmed() {
        givenOverdue(REF);
        givenOrder(order(
                REF, "CAPTURED", "40000.00", "VND",
                List.of(transaction("TX-1", "PAYMENT", "40000", "VND", "APPROVED"))
        ));

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
    }

    @Test
    void capturedOrder_withNonVndCurrency_isNotConfirmed() {
        givenOverdue(REF);
        givenOrder(order(
                REF, "CAPTURED", "50000.00", "USD",
                List.of(approvedPayment())
        ));

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
    }

    @Test
    void capturedOrder_withoutApprovedPaymentTransaction_isNotConfirmed() {
        givenOverdue(REF);
        givenOrder(order(
                REF, "CAPTURED", "50000.00", "VND",
                List.of(
                        transaction("TX-1", "REFUND", "50000", "VND", "APPROVED"),
                        transaction("TX-2", "PAYMENT", "50000", "VND", "DECLINED")
                )
        ));

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
    }

    @Test
    void capturedOrder_withoutTransactionList_isNotConfirmed() {
        givenOverdue(REF);
        givenOrder(order(REF, "CAPTURED", "50000.00", "VND", null));

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
    }

    // ===== các trường hợp phải giữ nguyên PENDING =====

    @Test
    void orderWithDifferentInvoiceNumber_isIgnored() {
        givenOverdue(REF);
        givenOrder(order(
                "PAY-OTHER", "CANCELLED", "50000.00", "VND", List.of()
        ));

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
    }

    @Test
    void unknownOrderStatus_keepsPaymentPending() {
        givenOverdue(REF);
        givenOrder(order("PROCESSING"));

        scheduler.processExpiredPayments();

        verifyNotExpiredAndNotConfirmed();
        verify(sePayOrderApiClient, never()).cancelOrder(anyString());
    }

    // ===== một payment lỗi không chặn các payment khác =====

    @Test
    void failureOnOnePayment_doesNotStopOthers() {
        givenOverdue("PAY-A", "PAY-B");
        when(sePayOrderApiClient.findOrderDetail("PAY-A"))
                .thenThrow(new RuntimeException("SePay down"));
        when(sePayOrderApiClient.findOrderDetail("PAY-B"))
                .thenReturn(Optional.empty());

        scheduler.processExpiredPayments();

        verify(paymentExpirationService).expireIfPending("PAY-B");
        verify(paymentExpirationService, never()).expireIfPending("PAY-A");
    }
}
