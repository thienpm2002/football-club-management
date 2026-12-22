package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.constant.SePayConstants;
import com.thienpm.footballclub.finance.dto.payment.SePayCheckoutData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Base64;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class SePayCheckoutService {

    private static final String CURRENCY = SePayConstants.CURRENCY_VND;
    private static final String OPERATION = "PURCHASE";
    private static final String PAYMENT_METHOD = "BANK_TRANSFER";
    private static final String LANGUAGE = "vi";
    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private static final String[] SIGNED_FIELDS = {
            "order_amount",
            "merchant",
            "currency",
            "operation",
            "order_description",
            "order_invoice_number",
            "customer_id",
            "payment_method",
            "success_url",
            "error_url",
            "cancel_url"
    };

    private final SePayProperties sePayProperties;

    public SePayCheckoutData createCheckoutData(
            Long amount,
            Long paymentId,
            String paymentReference,
            String orderDescription
    ) {
        validateConfiguration();
        validateInput(amount, paymentReference, orderDescription);

        Map<String, String> fields = new LinkedHashMap<>();

        fields.put("order_amount", amount.toString());
        fields.put("merchant", sePayProperties.merchantId());
        fields.put("currency", CURRENCY);
        fields.put("operation", OPERATION);
        fields.put("order_description", orderDescription);
        fields.put("order_invoice_number", paymentReference);
        fields.put("payment_method", PAYMENT_METHOD);
        fields.put("success_url", buildReturnUrl(sePayProperties.successUrl(), paymentId));
        fields.put("error_url", buildReturnUrl(sePayProperties.errorUrl(), paymentId));
        fields.put("cancel_url", buildReturnUrl(sePayProperties.cancelUrl(), paymentId));
        fields.put("lang", LANGUAGE);

        String signature = generateSignature(fields);
        fields.put("signature", signature);

        log.debug("[SEPAY-CHECKOUT] Tạo form checkout. paymentReference={}, amount={}",
                paymentReference, amount);

        return new SePayCheckoutData(
                sePayProperties.checkoutUrl(),
                Collections.unmodifiableMap(fields)
        );
    }

    private String generateSignature(Map<String, String> fields) {
        StringBuilder signedData = new StringBuilder();

        for (String field : SIGNED_FIELDS) {
            String value = fields.get(field);

            if (!StringUtils.hasText(value) || "0".equals(value)) {
                continue;
            }

            if (!signedData.isEmpty()) {
                signedData.append(",");
            }

            signedData.append(field)
                    .append("=")
                    .append(value);
        }

        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);

            SecretKeySpec secretKeySpec = new SecretKeySpec(
                    sePayProperties.secretKey()
                            .getBytes(StandardCharsets.UTF_8),
                    HMAC_ALGORITHM
            );

            mac.init(secretKeySpec);

            byte[] hash = mac.doFinal(
                    signedData.toString()
                            .getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hash);

        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException(
                    "Không thể tạo chữ ký thanh toán SePay.",
                    ex
            );
        }
    }

    private void validateConfiguration() {
        if (!StringUtils.hasText(sePayProperties.merchantId())
                || !StringUtils.hasText(sePayProperties.secretKey())
                || !StringUtils.hasText(sePayProperties.checkoutUrl())) {
            log.error("[SEPAY-CHECKOUT] Cấu hình SePay chưa đầy đủ (merchantId/secretKey/checkoutUrl).");
            throw new IllegalStateException(
                    "Cấu hình SePay chưa đầy đủ."
            );
        }
    }

    private void validateInput(
            Long amount,
            String paymentReference,
            String orderDescription
    ) {
        if (amount == null
                || amount <= 0
                || !StringUtils.hasText(paymentReference)
                || !StringUtils.hasText(orderDescription)) {
            log.warn("[SEPAY-CHECKOUT] Dữ liệu tạo checkout không hợp lệ. amount={}, paymentReference={}",
                    amount, paymentReference);
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_CHECKOUT_INVALID_INPUT
            );
        }
    }

    private String buildReturnUrl(String baseUrl, Long paymentId) {
        if (!StringUtils.hasText(baseUrl) || paymentId == null) {
            throw new IllegalStateException(
                    "Thiếu cấu hình URL quay về của SePay hoặc paymentId."
            );
        }

        return baseUrl + "?paymentId=" + paymentId;
    }
}

