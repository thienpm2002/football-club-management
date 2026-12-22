package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.constant.SePayConstants;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayIpnRequest;
import com.thienpm.footballclub.finance.service.PaymentConfirmationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Slf4j
@Service
@RequiredArgsConstructor
public class SePayIpnService {

    private final SePayProperties sePayProperties;
    private final PaymentConfirmationService paymentConfirmationService;

    public void handleIpn(String receivedSecret, SePayIpnRequest request) {
        verifySecretKey(receivedSecret);
        validateRequest(request);

        log.info("[IPN] Nhận IPN SePay. type={}, invoice={}, orderStatus={}, transactionUuid={}, transactionId={}, transactionStatus={}, amount={}",
                request.notificationType(),
                request.order().orderInvoiceNumber(),
                request.order().orderStatus(),
                request.transaction().id(),
                request.transaction().transactionId(),
                request.transaction().transactionStatus(),
                request.transaction().transactionAmount());

        // Chỉ xử lý thông báo đơn hàng đã thanh toán.
        // Các loại notification khác được acknowledge nhưng không thay đổi dữ liệu.
        if (!SePayConstants.NOTIFICATION_ORDER_PAID.equals(request.notificationType())) {
            log.info("[IPN] Bỏ qua IPN không phải ORDER_PAID. type={}, invoice={}",
                    request.notificationType(),
                    request.order().orderInvoiceNumber());
            return;
        }

        paymentConfirmationService.confirmOnline(
                PaymentConfirmationService.Source.IPN,
                request.order().orderInvoiceNumber(),
                request.transaction().transactionId(),
                request.order().orderAmount(),
                request.order().orderCurrency(),
                request.order().orderStatus(),
                request.transaction().transactionAmount(),
                request.transaction().transactionCurrency(),
                request.transaction().transactionStatus(),
                request.transaction().transactionType()
        );
    }

    private void verifySecretKey(String receivedSecret) {
        String configuredSecret = sePayProperties.ipnSecretKey();

        if (!StringUtils.hasText(configuredSecret)) {
            log.error("[IPN] Chưa cấu hình ipn-secret-key, từ chối mọi IPN.");
            throw new BusinessException(BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED);
        }

        if (!StringUtils.hasText(receivedSecret)) {
            log.warn("[IPN] IPN thiếu header X-Secret-Key.");
            throw new BusinessException(BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED);
        }

        boolean matched = MessageDigest.isEqual(
                configuredSecret.getBytes(StandardCharsets.UTF_8),
                receivedSecret.getBytes(StandardCharsets.UTF_8)
        );

        if (!matched) {
            // Không log giá trị secret nhận được.
            log.warn("[IPN] IPN sai X-Secret-Key.");
            throw new BusinessException(BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED);
        }
    }

    private void validateRequest(SePayIpnRequest request) {
        if (request == null
                || request.timestamp() == null
                || !StringUtils.hasText(request.notificationType())
                || request.order() == null
                || request.transaction() == null) {
            log.warn("[IPN] IPN thiếu trường bắt buộc (timestamp/notification_type/order/transaction).");
            throw new BusinessException(BusinessErrorCode.PAYMENT_IPN_INVALID);
        }
    }
}