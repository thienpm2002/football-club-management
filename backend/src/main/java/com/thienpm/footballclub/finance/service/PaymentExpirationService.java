package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.finance.constant.SePayConstants;
import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentExpirationService {

    private static final String SEPAY_PROVIDER = SePayConstants.PROVIDER;

    private final PaymentRepository paymentRepository;
    private final AuditRecordService auditRecordService;

    @Transactional
    public void expireIfPending(String paymentReference) {
        Payment payment = paymentRepository
                .findByPaymentReferenceForUpdate(paymentReference)
                .orElse(null);

        if (payment == null) {
            log.warn("[PAYMENT] Hết hạn: không tìm thấy payment. paymentReference={}", paymentReference);
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        // Kiểm tra lại trạng thái sau khi đã khóa Payment.
        if (payment.getStatus() != PaymentStatus.PENDING
                || payment.getPaymentMethod() != PaymentMethod.ONLINE_GATEWAY
                || !SEPAY_PROVIDER.equals(payment.getProvider())
                || payment.getExpiresAt() == null
                || payment.getExpiresAt().isAfter(now)) {
            log.info("[PAYMENT] Bỏ qua đánh dấu hết hạn (đã đổi trạng thái hoặc chưa tới hạn). paymentId={}, status={}, expiresAt={}",
                    payment.getId(), payment.getStatus(), payment.getExpiresAt());
            return;
        }

        payment.setStatus(PaymentStatus.EXPIRED);

        User contributor = payment.getContribution().getContributor();

        auditRecordService.record(
                null,
                AuditAction.PAYMENT_EXPIRED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        contributor != null ? contributor.getEmail() : null,
                        PaymentStatus.EXPIRED.name()
                ),
                null,
                Map.of(
                        "paymentStatus", Map.of(
                                "before", PaymentStatus.PENDING.name(),
                                "after", PaymentStatus.EXPIRED.name()
                        ),
                        "provider", SEPAY_PROVIDER,
                        "paymentMethod", PaymentMethod.ONLINE_GATEWAY.name()
                )
        );

        log.info("[PAYMENT] Payment hết hạn. paymentId={}, paymentReference={}, contributionId={}, expiresAt={}",
                payment.getId(), paymentReference,
                payment.getContribution().getId(), payment.getExpiresAt());
    }
}
