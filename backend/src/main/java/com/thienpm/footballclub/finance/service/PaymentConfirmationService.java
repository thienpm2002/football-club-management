package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.constant.SePayConstants;
import com.thienpm.footballclub.finance.entity.Contribution;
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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentConfirmationService {

    /** Nguồn kích hoạt xác nhận online, dùng để truy vết khi IPN và scheduler chạy đua. */
    public enum Source {
        IPN,
        SCHEDULER,
        USER_RETRY
    }

    private record OnlineConfirmation(
            Source source,
            String paymentReference,
            String providerTransactionId,
            String orderAmount,
            String transactionAmount
    ) {
    }

    private static final String SEPAY_PROVIDER = SePayConstants.PROVIDER;
    private static final String VND = SePayConstants.CURRENCY_VND;

    private final PaymentRepository paymentRepository;
    private final ContributionRepository contributionRepository;

    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;

    private final FinanceAccessPolicy accessPolicy;


    @Transactional
    public void confirmCash(Long managerId, Long paymentId) {
        User manager = accessPolicy.requireManager(managerId);

        Payment payment = paymentRepository.findWithDetailsByIdForUpdate(paymentId)
                .orElseThrow(() -> {
                    log.warn("[PAYMENT] Xác nhận tiền mặt: không tìm thấy payment. managerId={}, paymentId={}",
                            managerId, paymentId);
                    return new BusinessException(BusinessErrorCode.PAYMENT_NOT_FOUND);
                });

        if (payment.getPaymentMethod() != PaymentMethod.CASH
                || payment.getStatus() != PaymentStatus.PENDING) {
            log.warn("[PAYMENT] Xác nhận tiền mặt bị từ chối: payment không hợp lệ. managerId={}, paymentId={}, method={}, status={}",
                    managerId, paymentId, payment.getPaymentMethod(), payment.getStatus());
            throw new BusinessException(BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE);
        }

        Contribution contribution = contributionRepository
                .findWithDetailsByIdForUpdate(payment.getContribution().getId())
                .orElseThrow(() -> {
                    log.error("[PAYMENT] Xác nhận tiền mặt: payment trỏ tới contribution không tồn tại. paymentId={}, contributionId={}",
                            paymentId, payment.getContribution().getId());
                    return new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_FOUND);
                });

        if (contribution.getStatus() != ContributionStatus.PENDING) {
            log.warn("[PAYMENT] Xác nhận tiền mặt bị từ chối: contribution không còn PENDING. managerId={}, paymentId={}, contributionId={}, contributionStatus={}",
                    managerId, paymentId, contribution.getId(), contribution.getStatus());
            throw new BusinessException(BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE);
        }

        LocalDateTime now = LocalDateTime.now();

        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setPaidAt(now);
        payment.setConfirmedAt(now);
        payment.setConfirmedBy(manager);

        contribution.setStatus(ContributionStatus.CONFIRMED);
        contribution.setConfirmedAt(now);

        auditRecordService.record(
                manager,
                AuditAction.PAYMENT_CASH_CONFIRMED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        contribution.getContributor().getEmail(),
                        PaymentStatus.SUCCEEDED.name()
                ),
                null,
                Map.of(
                        "paymentStatus", Map.of("before", "PENDING", "after", "SUCCEEDED"),
                        "contributionStatus", Map.of("before", "PENDING", "after", "CONFIRMED")
                )
        );

        notificationService.createNotification(
                contribution.getContributor(),
                manager,
                NotificationType.PAYMENT_CONFIRMED,
                "Thanh toán đã được xác nhận",
                manager.getDisplayName()
                        + " đã xác nhận khoản đóng góp "
                        + contribution.getCampaign().getName()
                        + " của bạn.",
                NotificationResourceType.CONTRIBUTION,
                contribution.getId()
        );

        log.info("[PAYMENT] Xác nhận tiền mặt thành công. managerId={}, paymentId={}, paymentReference={}, contributionId={}, amount={}",
                managerId, payment.getId(), payment.getPaymentReference(),
                contribution.getId(), payment.getAmount());
    }

    /**
     * Xác nhận thanh toán online từ IPN SePay (đã xác thực), từ scheduler đối soát hoặc retry.
     * Thứ tự quyết định:
     * 1. Dữ liệu không hợp lệ         -> ném lỗi
     * 2. Không có payment             -> ghi log, trả về
     * 3. Sai provider/phương thức     -> ném lỗi
     * 4. Transaction ID thuộc payment khác -> ném lỗi
     * 5. Payment đã SUCCEEDED         -> bỏ qua (idempotent)
     * 6. Sai số tiền                  -> ghi audit UNALLOCATED, trả về
     * 7. Contribution không nhận được -> ghi audit UNALLOCATED, trả về
     * 8. Còn lại                      -> xác nhận (kể cả khôi phục thanh toán muộn)
     */
    @Transactional
    public void confirmOnline(
            Source source,
            String paymentReference,
            String providerTransactionId,
            String orderAmount,
            String orderCurrency,
            String orderStatus,
            String transactionAmount,
            String transactionCurrency,
            String transactionStatus,
            String transactionType
    ) {
        OnlineConfirmation confirmation = new OnlineConfirmation(
                source,
                paymentReference,
                providerTransactionId,
                orderAmount,
                transactionAmount
        );

        validateOrReject(
                confirmation,
                orderCurrency,
                orderStatus,
                transactionCurrency,
                transactionStatus,
                transactionType
        );

        Payment payment = paymentRepository
                .findByPaymentReferenceForUpdate(paymentReference)
                .orElse(null);

        if (payment == null) {
            // IPN hợp lệ nhưng không có payment tương ứng: không thể xử lý, không cần SePay gửi lại.
            log.warn("[PAYMENT] Không tìm thấy Payment cho thanh toán online. source={}, paymentReference={}, transactionId={}, amount={}",
                    source, paymentReference, providerTransactionId, orderAmount);
            return;
        }

        requireSepayOnlinePayment(confirmation, payment);
        requireTransactionIdNotUsedByAnotherPayment(confirmation, payment);

        if (payment.getStatus() == PaymentStatus.SUCCEEDED) {
            logAlreadySucceeded(confirmation, payment);
            return;
        }

        if (!amountsMatch(payment, confirmation)) {
            rejectAmountMismatch(confirmation, payment);
            return;
        }

        Contribution contribution = lockContribution(payment);

        String unallocatedReason = findUnallocatedReason(contribution);

        if (unallocatedReason != null) {
            rejectUnallocated(confirmation, payment, contribution, unallocatedReason);
            return;
        }

        confirmPaymentAndContribution(confirmation, payment, contribution);
    }

    // ===================== Các bước của confirmOnline =====================

    private void validateOrReject(
            OnlineConfirmation confirmation,
            String orderCurrency,
            String orderStatus,
            String transactionCurrency,
            String transactionStatus,
            String transactionType
    ) {
        try {
            validateOnlineIpnData(
                    confirmation.paymentReference(),
                    confirmation.providerTransactionId(),
                    confirmation.orderAmount(),
                    orderCurrency,
                    orderStatus,
                    confirmation.transactionAmount(),
                    transactionCurrency,
                    transactionStatus,
                    transactionType
            );
        } catch (BusinessException exception) {
            log.warn("[PAYMENT] Dữ liệu thanh toán online không hợp lệ. source={}, paymentReference={}, transactionId={}, orderStatus={}, transactionStatus={}, transactionType={}, orderAmount={}, transactionAmount={}",
                    confirmation.source(), confirmation.paymentReference(),
                    confirmation.providerTransactionId(), orderStatus,
                    transactionStatus, transactionType,
                    confirmation.orderAmount(), confirmation.transactionAmount());
            throw exception;
        }
    }

    private void requireSepayOnlinePayment(
            OnlineConfirmation confirmation,
            Payment payment
    ) {
        if (!SEPAY_PROVIDER.equals(payment.getProvider())
                || payment.getPaymentMethod() != PaymentMethod.ONLINE_GATEWAY) {
            log.error("[PAYMENT] Payment không thuộc SePay/online nhưng nhận thanh toán online. source={}, paymentId={}, paymentReference={}, provider={}, method={}, transactionId={}",
                    confirmation.source(), payment.getId(),
                    confirmation.paymentReference(),
                    payment.getProvider(), payment.getPaymentMethod(),
                    confirmation.providerTransactionId());
            throw new BusinessException(BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH);
        }
    }

    /**
     * Transaction ID là duy nhất toàn hệ thống: kiểm tra trước cả khi payment đã SUCCEEDED,
     * để ID của payment khác không bị bỏ qua nhầm.
     */
    private void requireTransactionIdNotUsedByAnotherPayment(
            OnlineConfirmation confirmation,
            Payment payment
    ) {
        if (paymentRepository.existsByProviderTransactionIdAndIdNot(
                confirmation.providerTransactionId(),
                payment.getId()
        )) {
            log.error("[PAYMENT] Transaction ID đã được dùng cho payment khác. source={}, paymentId={}, paymentReference={}, transactionId={}",
                    confirmation.source(), payment.getId(),
                    confirmation.paymentReference(),
                    confirmation.providerTransactionId());
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_PROVIDER_TRANSACTION_ALREADY_USED
            );
        }
    }

    /** Payment đã SUCCEEDED: không xác nhận lại, không ghi đè ID đang lưu. */
    private void logAlreadySucceeded(
            OnlineConfirmation confirmation,
            Payment payment
    ) {
        if (confirmation.providerTransactionId()
                .equals(payment.getProviderTransactionId())) {
            log.info("[PAYMENT] Bỏ qua thanh toán online trùng lặp. source={}, paymentId={}, paymentReference={}, transactionId={}",
                    confirmation.source(), payment.getId(),
                    confirmation.paymentReference(),
                    confirmation.providerTransactionId());
            return;
        }

        // Chưa xác định được ID khác nhau là cùng một giao dịch hay hai giao dịch khác nhau.
        // Không xử lý gì thêm, giữ đủ thông tin để đối soát.
        log.warn("[PAYMENT] Payment đã SUCCEEDED nhưng nhận transaction ID khác, bỏ qua và không ghi đè. source={}, paymentId={}, paymentReference={}, existingTransactionId={}, incomingTransactionId={}, expectedAmount={}, orderAmount={}, transactionAmount={}",
                confirmation.source(), payment.getId(),
                confirmation.paymentReference(),
                payment.getProviderTransactionId(),
                confirmation.providerTransactionId(),
                payment.getAmount(),
                confirmation.orderAmount(), confirmation.transactionAmount());
    }

    private boolean amountsMatch(
            Payment payment,
            OnlineConfirmation confirmation
    ) {
        return amountMatches(payment.getAmount(), confirmation.orderAmount())
                && amountMatches(payment.getAmount(), confirmation.transactionAmount());
    }

    private void rejectAmountMismatch(
            OnlineConfirmation confirmation,
            Payment payment
    ) {
        log.error("[PAYMENT] Số tiền thanh toán online không khớp, cần đối soát thủ công. source={}, paymentId={}, paymentReference={}, expected={}, orderAmount={}, transactionAmount={}, transactionId={}",
                confirmation.source(), payment.getId(),
                confirmation.paymentReference(), payment.getAmount(),
                confirmation.orderAmount(), confirmation.transactionAmount(),
                confirmation.providerTransactionId());

        recordUnallocated(
                payment,
                confirmation.source(),
                confirmation.providerTransactionId(),
                "AMOUNT_MISMATCH",
                confirmation.transactionAmount()
        );
    }

    private Contribution lockContribution(Payment payment) {
        return contributionRepository
                .findWithDetailsByIdForUpdate(payment.getContribution().getId())
                .orElseThrow(() -> {
                    log.error("[PAYMENT] Payment trỏ tới contribution không tồn tại. paymentId={}, contributionId={}",
                            payment.getId(), payment.getContribution().getId());
                    return new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_FOUND);
                });
    }

    /**
     * Lý do không thể phân bổ tiền vào Contribution, hoặc null nếu phân bổ được.
     * "Đã có payment thành công khác" được ưu tiên hơn "không còn PENDING".
     */
    private String findUnallocatedReason(Contribution contribution) {
        boolean contributionPending =
                contribution.getStatus() == ContributionStatus.PENDING;

        boolean alreadyPaid = paymentRepository.existsByContribution_IdAndStatus(
                contribution.getId(),
                PaymentStatus.SUCCEEDED
        );

        if (alreadyPaid) {
            return "CONTRIBUTION_ALREADY_PAID";
        }

        if (!contributionPending) {
            return "CONTRIBUTION_NOT_PENDING";
        }

        return null;
    }

    private void rejectUnallocated(
            OnlineConfirmation confirmation,
            Payment payment,
            Contribution contribution,
            String reason
    ) {
        log.error("[PAYMENT] Đã nhận tiền nhưng không thể phân bổ vào Contribution, cần đối soát/hoàn tiền thủ công. source={}, reason={}, paymentId={}, paymentStatus={}, paymentReference={}, contributionId={}, contributionStatus={}, amount={}, transactionId={}",
                confirmation.source(), reason, payment.getId(), payment.getStatus(),
                confirmation.paymentReference(),
                contribution.getId(), contribution.getStatus(),
                payment.getAmount(), confirmation.providerTransactionId());

        recordUnallocated(
                payment,
                confirmation.source(),
                confirmation.providerTransactionId(),
                reason,
                confirmation.transactionAmount()
        );
    }

    private void confirmPaymentAndContribution(
            OnlineConfirmation confirmation,
            Payment payment,
            Contribution contribution
    ) {
        PaymentStatus previousStatus = payment.getStatus();
        boolean lateConfirmation = previousStatus != PaymentStatus.PENDING;

        if (lateConfirmation) {
            log.warn("[PAYMENT] Nhận thanh toán online muộn cho Payment đã {}. Khôi phục thành SUCCEEDED. source={}, paymentId={}, paymentReference={}, contributionId={}, transactionId={}",
                    previousStatus, confirmation.source(), payment.getId(),
                    confirmation.paymentReference(), contribution.getId(),
                    confirmation.providerTransactionId());
        }

        warnIfCampaignIsNotActive(payment, contribution);

        applyConfirmedState(payment, contribution, confirmation.providerTransactionId());
        recordConfirmationAudit(
                confirmation, payment, contribution, previousStatus, lateConfirmation
        );
        notifyContributor(contribution);

        log.info("[PAYMENT] Xác nhận thanh toán online thành công. source={}, paymentId={}, paymentReference={}, contributionId={}, transactionId={}, amount={}, previousStatus={}",
                confirmation.source(), payment.getId(),
                confirmation.paymentReference(), contribution.getId(),
                confirmation.providerTransactionId(), payment.getAmount(),
                previousStatus);
    }

    private void warnIfCampaignIsNotActive(
            Payment payment,
            Contribution contribution
    ) {
        if (contribution.getCampaign() != null
                && contribution.getCampaign().getStatus() != CampaignStatus.ACTIVE) {
            log.warn("[PAYMENT] Xác nhận thanh toán cho đợt không còn ACTIVE. paymentId={}, campaignId={}, campaignStatus={}",
                    payment.getId(),
                    contribution.getCampaign().getId(),
                    contribution.getCampaign().getStatus());
        }
    }

    private void applyConfirmedState(
            Payment payment,
            Contribution contribution,
            String providerTransactionId
    ) {
        LocalDateTime now = LocalDateTime.now();

        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setProviderTransactionId(providerTransactionId);
        payment.setPaidAt(now);
        payment.setConfirmedAt(now);
        payment.setConfirmedBy(null);

        contribution.setStatus(ContributionStatus.CONFIRMED);
        contribution.setConfirmedAt(now);
    }

    private void recordConfirmationAudit(
            OnlineConfirmation confirmation,
            Payment payment,
            Contribution contribution,
            PaymentStatus previousStatus,
            boolean lateConfirmation
    ) {
        auditRecordService.record(
                null,
                AuditAction.PAYMENT_ONLINE_CONFIRMED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        contribution.getContributor().getEmail(),
                        PaymentStatus.SUCCEEDED.name()
                ),
                null,
                Map.of(
                        "provider", SEPAY_PROVIDER,
                        "source", confirmation.source().name(),
                        "providerTransactionId", confirmation.providerTransactionId(),
                        "lateConfirmation", lateConfirmation,
                        "paymentStatus", Map.of(
                                "before", previousStatus.name(),
                                "after", "SUCCEEDED"
                        ),
                        "contributionStatus", Map.of(
                                "before", "PENDING",
                                "after", "CONFIRMED"
                        )
                )
        );
    }

    private void notifyContributor(Contribution contribution) {
        notificationService.createNotification(
                contribution.getContributor(),
                null,
                NotificationType.PAYMENT_CONFIRMED,
                "Thanh toán đã được xác nhận",
                "Khoản đóng góp "
                        + contribution.getCampaign().getName()
                        + " của bạn đã được SePay xác nhận thanh toán.",
                NotificationResourceType.CONTRIBUTION,
                contribution.getId()
        );
    }

    /**
     * SePay đã xác nhận có tiền nhưng hệ thống không phân bổ được vào Contribution.
     * Ghi audit để quản lý tra cứu và hoàn tiền thủ công.
     */
    private void recordUnallocated(
            Payment payment,
            Source source,
            String providerTransactionId,
            String reason,
            String receivedAmount
    ) {
        User contributor = payment.getContribution().getContributor();

        auditRecordService.record(
                null,
                AuditAction.PAYMENT_ONLINE_UNALLOCATED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        contributor != null ? contributor.getEmail() : null,
                        payment.getStatus().name()
                ),
                reason,
                Map.of(
                        "provider", SEPAY_PROVIDER,
                        "source", source.name(),
                        "providerTransactionId", providerTransactionId,
                        "expectedAmount", payment.getAmount(),
                        "receivedAmount", receivedAmount,
                        "contributionId", payment.getContribution().getId(),
                        "contributionStatus", payment.getContribution().getStatus().name()
                )
        );
    }

    private void validateOnlineIpnData(
            String paymentReference,
            String providerTransactionId,
            String orderAmount,
            String orderCurrency,
            String orderStatus,
            String transactionAmount,
            String transactionCurrency,
            String transactionStatus,
            String transactionType
    ) {
        if (!hasText(paymentReference)
                || !hasText(providerTransactionId)
                || !hasText(orderAmount)
                || !hasText(transactionAmount)) {
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_IPN_INVALID
            );
        }

        if (!SePayConstants.ORDER_STATUS_CAPTURED.equals(orderStatus)
                || !SePayConstants.TRANSACTION_STATUS_APPROVED.equals(transactionStatus)
                || !SePayConstants.TRANSACTION_TYPE_PAYMENT.equals(transactionType)
                || !VND.equals(orderCurrency)
                || !VND.equals(transactionCurrency)) {
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_IPN_INVALID
            );
        }

        try {
            BigDecimal orderValue = new BigDecimal(orderAmount);
            BigDecimal transactionValue = new BigDecimal(transactionAmount);

            if (orderValue.signum() <= 0
                    || transactionValue.signum() <= 0
                    || orderValue.compareTo(transactionValue) != 0) {
                throw new BusinessException(
                        BusinessErrorCode.PAYMENT_INVALID_AMOUNT
                );
            }
        } catch (NumberFormatException exception) {
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_INVALID_AMOUNT
            );
        }
    }

    private boolean amountMatches(Long expectedAmount, String actualAmount) {
        try {
            return new BigDecimal(actualAmount)
                    .compareTo(BigDecimal.valueOf(expectedAmount)) == 0;
        } catch (NumberFormatException exception) {
            return false;
        }
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
