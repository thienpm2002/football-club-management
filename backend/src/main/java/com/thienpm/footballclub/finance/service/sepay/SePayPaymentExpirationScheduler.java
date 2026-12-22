package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.finance.constant.SePayConstants;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayOrderDetailResponse;
import com.thienpm.footballclub.finance.repository.ExpiredPaymentCandidate;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.finance.service.PaymentConfirmationService;
import com.thienpm.footballclub.finance.service.PaymentExpirationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Component
@RequiredArgsConstructor
@Slf4j
public class SePayPaymentExpirationScheduler {

    private static final String ORDER_CAPTURED = SePayConstants.ORDER_STATUS_CAPTURED;
    private static final String ORDER_CANCELLED = SePayConstants.ORDER_STATUS_CANCELLED;
    private static final String ORDER_WAITING = SePayConstants.ORDER_STATUS_WAITING;

    private static final String TRANSACTION_APPROVED = SePayConstants.TRANSACTION_STATUS_APPROVED;
    private static final String TRANSACTION_PAYMENT = SePayConstants.TRANSACTION_TYPE_PAYMENT;
    private static final String VND = SePayConstants.CURRENCY_VND;

    private final PaymentRepository paymentRepository;
    private final SePayOrderApiClient sePayOrderApiClient;
    private final PaymentConfirmationService paymentConfirmationService;
    private final PaymentExpirationService paymentExpirationService;

    @Scheduled(
            fixedDelayString = "${sepay.expiration-check-interval-ms:60000}"
    )
    public void processExpiredPayments() {
        List<ExpiredPaymentCandidate> candidates =
                paymentRepository.findExpiredOnlinePayments(LocalDateTime.now());

        if (!candidates.isEmpty()) {
            log.info("[SCHEDULER] Có {} payment online quá hạn cần đối soát.", candidates.size());
        }

        for (ExpiredPaymentCandidate candidate : candidates) {
            try {
                processPayment(candidate);
            } catch (Exception exception) {
                // Một Payment lỗi không được làm dừng cả batch.
                log.error(
                        "Không thể xử lý Payment hết hạn. paymentReference={}",
                        candidate.getPaymentReference(),
                        exception
                );
            }
        }
    }


    private void processPayment(ExpiredPaymentCandidate candidate) {
        Optional<SePayOrderDetailResponse.Data> orderResult =
                sePayOrderApiClient.findOrderDetail(
                        candidate.getPaymentReference()
                );

        // SePay chưa từng tạo order cho Payment này.
        if (orderResult.isEmpty()) {
            log.info(
                    "[SCHEDULER] SePay chưa có order cho Payment đã hết hạn. paymentReference={}",
                    candidate.getPaymentReference()
            );

            paymentExpirationService.expireIfPending(
                    candidate.getPaymentReference()
            );

            return;
        }

        SePayOrderDetailResponse.Data order = orderResult.get();

        if (!isExpectedOrder(candidate, order)) {
            log.warn(
                    "Thông tin đơn hàng SePay không khớp Payment. paymentReference={}",
                    candidate.getPaymentReference()
            );

            return;
        }

        String orderStatus = order.orderStatus();

        if (ORDER_CAPTURED.equals(orderStatus)) {
            confirmCapturedOrder(candidate, order);
            return;
        }

        if (ORDER_CANCELLED.equals(orderStatus)) {
            paymentExpirationService.expireIfPending(
                    candidate.getPaymentReference()
            );

            return;
        }

        if (ORDER_WAITING.equals(orderStatus)) {
            cancelWaitingOrder(candidate);
            return;
        }

        log.info(
                "[SCHEDULER] Đơn SePay chưa ở trạng thái kết thúc, giữ PENDING để kiểm tra lại. paymentReference={}, orderStatus={}",
                candidate.getPaymentReference(),
                orderStatus
        );
    }


    private void confirmCapturedOrder(
            ExpiredPaymentCandidate candidate,
            SePayOrderDetailResponse.Data order
    ) {
        if (!VND.equals(order.orderCurrency())
                || !amountMatches(candidate.getAmount(), order.orderAmount())) {
            log.error(
                    "Đơn CAPTURED nhưng số tiền hoặc tiền tệ không hợp lệ. paymentReference={}",
                    candidate.getPaymentReference()
            );
            return;
        }

        if (order.transactions() == null) {
            return;
        }

        SePayOrderDetailResponse.Transaction transaction =
                order.transactions()
                        .stream()
                        .filter(this::isApprovedPaymentTransaction)
                        .filter(item -> VND.equals(item.transactionCurrency()))
                        .filter(item -> amountMatches(
                                candidate.getAmount(),
                                item.transactionAmount()
                        ))
                        .findFirst()
                        .orElse(null);

        if (transaction == null
                || transaction.transactionId() == null
                || transaction.transactionId().isBlank()) {
            log.warn(
                    "Đơn CAPTURED chưa có giao dịch PAYMENT hợp lệ. paymentReference={}",
                    candidate.getPaymentReference()
            );
            return;
        }

        paymentConfirmationService.confirmOnline(
                PaymentConfirmationService.Source.SCHEDULER,
                candidate.getPaymentReference(),
                transaction.transactionId(),
                order.orderAmount(),
                order.orderCurrency(),
                order.orderStatus(),
                transaction.transactionAmount(),
                transaction.transactionCurrency(),
                transaction.transactionStatus(),
                transaction.transactionType()
        );
    }

    private void cancelWaitingOrder(ExpiredPaymentCandidate candidate) {
        String paymentReference = candidate.getPaymentReference();

        try {
            sePayOrderApiClient.cancelOrder(paymentReference);

            log.info("[SCHEDULER] Đã hủy đơn SePay quá hạn. paymentReference={}", paymentReference);

            // Chỉ đánh dấu EXPIRED sau khi SePay xác nhận hủy thành công.
            paymentExpirationService.expireIfPending(paymentReference);

        } catch (RestClientException exception) {
            log.warn(
                    "SePay từ chối hoặc không phản hồi yêu cầu hủy. "
                            + "Sẽ truy vấn lại trạng thái đơn. paymentReference={}",
                    paymentReference,
                    exception
            );

            reconcileAfterCancelFailure(candidate);
        }
    }

    private void reconcileAfterCancelFailure(
            ExpiredPaymentCandidate candidate
    ) {
        try {
            Optional<SePayOrderDetailResponse.Data> latestOrderResult =
                    sePayOrderApiClient.findOrderDetail(
                            candidate.getPaymentReference()
                    );

            // Order không còn tồn tại: Payment đã quá hạn nên có thể EXPIRED.
            if (latestOrderResult.isEmpty()) {
                paymentExpirationService.expireIfPending(
                        candidate.getPaymentReference()
                );

                return;
            }

            SePayOrderDetailResponse.Data latestOrder =
                    latestOrderResult.get();

            if (!isExpectedOrder(candidate, latestOrder)) {
                return;
            }

            if (ORDER_CAPTURED.equals(latestOrder.orderStatus())) {
                confirmCapturedOrder(candidate, latestOrder);
                return;
            }

            if (ORDER_CANCELLED.equals(latestOrder.orderStatus())) {
                paymentExpirationService.expireIfPending(
                        candidate.getPaymentReference()
                );
            }

            // Nếu vẫn đang chờ hoặc không xác định:
            // giữ PENDING để scheduler tiếp tục xử lý ở lần sau.

        } catch (Exception exception) {
            log.error(
                    "Không thể đối soát lại đơn sau khi hủy thất bại. paymentReference={}",
                    candidate.getPaymentReference(),
                    exception
            );
        }
    }

    private boolean isExpectedOrder(
            ExpiredPaymentCandidate candidate,
            SePayOrderDetailResponse.Data order
    ) {
        return order != null
                && candidate.getPaymentReference()
                .equals(order.orderInvoiceNumber());
    }

    private boolean isApprovedPaymentTransaction(
            SePayOrderDetailResponse.Transaction transaction
    ) {
        return transaction != null
                && TRANSACTION_PAYMENT.equals(transaction.transactionType())
                && TRANSACTION_APPROVED.equals(transaction.transactionStatus());
    }

    private boolean amountMatches(Long expectedAmount, String actualAmount) {
        if (expectedAmount == null || actualAmount == null) {
            return false;
        }

        try {
            return new BigDecimal(actualAmount)
                    .compareTo(BigDecimal.valueOf(expectedAmount)) == 0;
        } catch (NumberFormatException exception) {
            return false;
        }
    }
}
