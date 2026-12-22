package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.common.util.UniqueConstraintViolations;
import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.constant.FinanceConstraints;
import com.thienpm.footballclub.finance.constant.SePayConstants;
import com.thienpm.footballclub.finance.dto.payment.*;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayOrderDetailResponse;
import com.thienpm.footballclub.finance.entity.Contribution;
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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {
    
    private final PaymentRepository paymentRepository;
    private final ContributionRepository contributionRepository;
    private final UserRepository userRepository;

    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;
    private final SePayCheckoutService sePayCheckoutService;
    private final SePayOrderApiClient sePayOrderApiClient;
    private final PaymentConfirmationService paymentConfirmationService;

    private final AvatarUrlResolver avatarUrlResolver;
    private final FinanceAccessPolicy accessPolicy;

    private final SePayProperties sePayProperties;

    private static final Set<String> PAYMENT_SORT_FIELDS = Set.of(
            "id",
            "createdAt"
    );

    @Transactional
    public CreatePaymentResponse createPayment(
            Long userId,
            Long contributionId,
            CreatePaymentRequest request
    ) {
        accessPolicy.requireActiveMember(userId);

        Contribution contribution = contributionRepository.findWithDetailsByIdForUpdate(contributionId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_FOUND));

        if (contribution.getContributor() == null
                || !contribution.getContributor().getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if(contribution.getStatus() != ContributionStatus.PENDING) {
            throw new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_PENDING);
        }

        if(contribution.getCampaign().getStatus() != CampaignStatus.ACTIVE) {
            throw new BusinessException(BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE);
        }

        if (paymentRepository.existsByContribution_IdAndStatus(
                contributionId,
                PaymentStatus.PENDING
        )) {
            log.warn("[PAYMENT] Tạo payment bị từ chối: đã có payment PENDING. userId={}, contributionId={}",
                    userId, contributionId);
            throw new BusinessException(BusinessErrorCode.PAYMENT_ALREADY_PENDING);
        }

        if (paymentRepository.existsByContribution_IdAndStatus(
                contributionId,
                PaymentStatus.SUCCEEDED
        )) {
            log.warn("[PAYMENT] Tạo payment bị từ chối: đã có payment SUCCEEDED. userId={}, contributionId={}",
                    userId, contributionId);
            throw new BusinessException(BusinessErrorCode.PAYMENT_ALREADY_SUCCEEDED);
        }

        Payment payment = new Payment();

        payment.setContribution(contribution);
        payment.setAmount(contribution.getAmount());
        payment.setPaymentMethod(request.paymentMethod());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setPaymentReference(generatePaymentReference());

        if (request.paymentMethod() == PaymentMethod.ONLINE_GATEWAY) {
            payment.setProvider(SePayConstants.PROVIDER);
            payment.setExpiresAt(
                    LocalDateTime.now().plusMinutes(
                            sePayProperties.paymentExpirationMinutes()
                    )
            );
        }

        try {
            paymentRepository.saveAndFlush(payment);
        } catch (DataIntegrityViolationException ex) {
            if (UniqueConstraintViolations.isViolationOf(
                    ex, FinanceConstraints.UK_PAYMENTS_ONE_PENDING)) {
                log.warn("[PAYMENT] Tạo payment bị từ chối do tranh chấp đồng thời (uk_payments_one_pending). userId={}, contributionId={}",
                        userId, contributionId);
                throw new BusinessException(
                        BusinessErrorCode.PAYMENT_ALREADY_EXISTS
                );
            }

            throw ex;
        }

        auditRecordService.record(
                contribution.getContributor(),
                AuditAction.PAYMENT_CREATED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        contribution.getContributor().getEmail(),
                        payment.getStatus().name()
                ),
                null,
                Map.of(
                        "contributionId", contribution.getId(),
                        "amount", payment.getAmount(),
                        "paymentMethod", payment.getPaymentMethod().name(),
                        "paymentReference", payment.getPaymentReference()
                )
        );

        log.info("[PAYMENT] Tạo payment. paymentId={}, paymentReference={}, contributionId={}, userId={}, method={}, amount={}, expiresAt={}",
                payment.getId(), payment.getPaymentReference(), contribution.getId(),
                userId, payment.getPaymentMethod(), payment.getAmount(), payment.getExpiresAt());

        SePayCheckoutData checkoutData = null;

        if (request.paymentMethod() == PaymentMethod.ONLINE_GATEWAY) {
            checkoutData = sePayCheckoutService.createCheckoutData(
                    payment.getAmount(),
                    payment.getId(),
                    payment.getPaymentReference(),
                    "Dong gop CLB"
            );
        }

        if(request.paymentMethod() == PaymentMethod.CASH) {
            // Gửi thông báo
            List<User> managers = userRepository.findAllByRole_Name("CLUB_MANAGER")
                    .stream()
                    .filter(manager -> !Objects.equals(manager.getId(), userId))
                    .toList();

            notificationService.createNotifications(
                    managers,
                    contribution.getContributor(),
                    NotificationType.PAYMENT_CASH_PENDING,
                    "Yêu cầu thanh toán tiền mặt mới",
                    contribution.getContributor().getDisplayName()
                            + " đã gửi yêu cầu thanh toán tiền mặt cho khoản đóng góp "
                            + contribution.getCampaign().getName() + ".",
                    NotificationResourceType.CONTRIBUTION_CAMPAIGN,
                    contribution.getCampaign().getId()
            );
        }

        return new CreatePaymentResponse(
                toPaymentResponse(payment),
                checkoutData
        );
    }


    /**
     * Tạo Payment Attempt online mới sau khi đã xác minh Payment/order cũ
     * không còn khả năng nhận thanh toán.
     */
    @Transactional
    public CreatePaymentResponse retryOnlinePayment(
            Long userId,
            Long paymentId
    ) {
        accessPolicy.requireActiveMember(userId);

        Payment oldPayment = paymentRepository
                .findWithDetailsByIdForUpdate(paymentId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.PAYMENT_NOT_FOUND
                ));

        Contribution initialContribution = oldPayment.getContribution();

        if (initialContribution == null
                || initialContribution.getContributor() == null
                || !initialContribution.getContributor().getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (oldPayment.getPaymentMethod() != PaymentMethod.ONLINE_GATEWAY
                || !SePayConstants.PROVIDER.equals(oldPayment.getProvider())) {
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
            );
        }

        // Payment đã thành công thì không tạo attempt mới.
        if (oldPayment.getStatus() == PaymentStatus.SUCCEEDED) {
            return new CreatePaymentResponse(
                    toPaymentResponse(oldPayment),
                    null
            );
        }

        // Khóa Contribution để đồng bộ với luồng tạo Payment Attempt ban đầu.
        Contribution contribution = contributionRepository
                .findWithDetailsByIdForUpdate(initialContribution.getId())
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.CONTRIBUTION_NOT_FOUND
                ));

        if (contribution.getContributor() == null
                || !contribution.getContributor().getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (contribution.getStatus() != ContributionStatus.PENDING) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_NOT_PENDING
            );
        }

        // Kiểm tra trạng thái order trước khi quyết định tạo attempt mới.
        Optional<SePayOrderDetailResponse.Data> orderResult =
                sePayOrderApiClient.findOrderDetail(
                        oldPayment.getPaymentReference()
                );

        if (orderResult.isPresent()) {
            SePayOrderDetailResponse.Data order = orderResult.get();

            if (!oldPayment.getPaymentReference().equals(order.orderInvoiceNumber())) {
                log.error(
                        "[PAYMENT-RETRY] Mã hóa đơn SePay không khớp. paymentId={}, expectedReference={}, actualReference={}",
                        oldPayment.getId(),
                        oldPayment.getPaymentReference(),
                        order.orderInvoiceNumber()
                );

                throw new BusinessException(
                        BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
                );
            }

            String orderStatus = order.orderStatus();

            if (SePayConstants.ORDER_STATUS_CAPTURED.equals(orderStatus)) {
                confirmCapturedOrderFromRetry(oldPayment, order);

                return new CreatePaymentResponse(
                        toPaymentResponse(oldPayment),
                        null
                );
            }

            if (SePayConstants.ORDER_STATUS_WAITING.equals(orderStatus)) {
                // Order đang chờ thanh toán: yêu cầu hủy và xác minh lại.
                boolean captured = cancelSePayOrderForRetry(oldPayment);

                if (captured) {
                    return new CreatePaymentResponse(
                            toPaymentResponse(oldPayment),
                            null
                    );
                }
            } else if (!SePayConstants.ORDER_STATUS_CANCELLED.equals(orderStatus)) {
                log.warn(
                        "[PAYMENT-RETRY] Trạng thái order chưa hỗ trợ retry. paymentId={}, paymentReference={}, orderStatus={}",
                        oldPayment.getId(),
                        oldPayment.getPaymentReference(),
                        orderStatus
                );

                throw new BusinessException(
                        BusinessErrorCode.PAYMENT_RETRY_NOT_POSSIBLE
                );
            }
        }

        // Campaign phải còn ACTIVE mới được tạo attempt mới.
        if (contribution.getCampaign().getStatus() != CampaignStatus.ACTIVE) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
            );
        }

        // Chỉ chuyển Payment cũ sang CANCELLED nếu nó còn PENDING.
        cancelOldPaymentForRetry(
                oldPayment,
                contribution.getContributor()
        );

        // Flush để giải phóng unique constraint cho Payment PENDING cũ.
        paymentRepository.flush();

        if (paymentRepository.existsByContribution_IdAndStatus(
                contribution.getId(),
                PaymentStatus.PENDING
        )) {
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_ALREADY_PENDING
            );
        }

        Payment newPayment = new Payment();

        newPayment.setContribution(contribution);
        newPayment.setAmount(contribution.getAmount());
        newPayment.setPaymentMethod(PaymentMethod.ONLINE_GATEWAY);
        newPayment.setStatus(PaymentStatus.PENDING);
        newPayment.setProvider(SePayConstants.PROVIDER);
        newPayment.setPaymentReference(generatePaymentReference());
        newPayment.setExpiresAt(
                LocalDateTime.now().plusMinutes(
                        sePayProperties.paymentExpirationMinutes()
                )
        );

        try {
            paymentRepository.saveAndFlush(newPayment);
        } catch (DataIntegrityViolationException ex) {
            if (UniqueConstraintViolations.isViolationOf(
                    ex, FinanceConstraints.UK_PAYMENTS_ONE_PENDING)) {
                throw new BusinessException(
                        BusinessErrorCode.PAYMENT_ALREADY_EXISTS
                );
            }

            throw ex;
        }

        auditRecordService.record(
                contribution.getContributor(),
                AuditAction.PAYMENT_CREATED,
                AuditTargetType.PAYMENT,
                newPayment.getId(),
                new AuditTargetSnapshot(
                        newPayment.getPaymentReference(),
                        contribution.getContributor().getEmail(),
                        newPayment.getStatus().name()
                ),
                null,
                Map.of(
                        "contributionId", contribution.getId(),
                        "amount", newPayment.getAmount(),
                        "paymentMethod", newPayment.getPaymentMethod().name(),
                        "paymentReference", newPayment.getPaymentReference(),
                        "retryOfPaymentId", oldPayment.getId()
                )
        );

        SePayCheckoutData checkoutData =
                sePayCheckoutService.createCheckoutData(
                        newPayment.getAmount(),
                        newPayment.getId(),
                        newPayment.getPaymentReference(),
                        "Dong gop CLB"
                );

        log.info(
                "[PAYMENT-RETRY] Tạo Payment Attempt mới. oldPaymentId={}, newPaymentId={}, oldReference={}, newReference={}, contributionId={}, userId={}",
                oldPayment.getId(),
                newPayment.getId(),
                oldPayment.getPaymentReference(),
                newPayment.getPaymentReference(),
                contribution.getId(),
                userId
        );

        return new CreatePaymentResponse(
                toPaymentResponse(newPayment),
                checkoutData
        );
    }


    @Transactional(readOnly = true)
    public Page<PaymentResponse> getPayments(
            Long userId,
            Long contributionId,
            PaginationRequest request
    ) {
        accessPolicy.requireActiveMember(userId);

        Contribution contribution = contributionRepository.findWithDetailsById(contributionId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_FOUND));

        if (contribution.getContributor() == null
                || !contribution.getContributor().getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        Pageable pageable = PaginationHelper.toPageable(
                request,
                PAYMENT_SORT_FIELDS
        );

        return paymentRepository
                .findAllByContribution_Id(contributionId, pageable)
                .map(this::toPaymentResponse);
    }

    @Transactional(readOnly = true)
    public PaymentDetailResponse getPaymentDetail(
            Long userId,
            Long paymentId
    ) {
        accessPolicy.requireActiveMember(userId);

        Payment payment = paymentRepository.findWithDetailsById(paymentId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.PAYMENT_NOT_FOUND));

        Contribution contribution = payment.getContribution();

        if (contribution.getContributor() == null
                || !userId.equals(contribution.getContributor().getId())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        return toPaymentDetailResponse(payment);

    }

    @Transactional
    public void cancelPayment(
            Long userId,
            Long paymentId
    ) {
        accessPolicy.requireActiveMember(userId);

        Payment payment = paymentRepository
                .findWithDetailsByIdForUpdate(paymentId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.PAYMENT_NOT_FOUND
                ));

        Contribution contribution = payment.getContribution();

        if (contribution == null
                || contribution.getContributor() == null
                || !contribution.getContributor().getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (payment.getStatus() != PaymentStatus.PENDING
                || payment.getPaymentMethod() != PaymentMethod.CASH
                || contribution.getStatus() != ContributionStatus.PENDING) {
            log.warn("[PAYMENT] Hủy payment bị từ chối. userId={}, paymentId={}, method={}, status={}, contributionStatus={}",
                    userId, paymentId, payment.getPaymentMethod(),
                    payment.getStatus(), contribution.getStatus());
            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_NOT_CANCELLABLE
            );
        }

        payment.setStatus(PaymentStatus.CANCELLED);

        auditRecordService.record(
                contribution.getContributor(),
                AuditAction.PAYMENT_CANCELLED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        contribution.getContributor().getEmail(),
                        PaymentStatus.CANCELLED.name()
                ),
                null,
                Map.of(
                        "status",
                        Map.of(
                                "before", PaymentStatus.PENDING.name(),
                                "after", PaymentStatus.CANCELLED.name()
                        )
                )
        );

        log.info("[PAYMENT] Hủy payment tiền mặt. userId={}, paymentId={}, paymentReference={}, contributionId={}",
                userId, paymentId, payment.getPaymentReference(), contribution.getId());

        List<User> managers = userRepository.findAllByRole_Name("CLUB_MANAGER")
                .stream()
                .filter(manager -> !Objects.equals(manager.getId(), userId))
                .toList();

        notificationService.createNotifications(
                managers,
                contribution.getContributor(),
                NotificationType.PAYMENT_CASH_CANCELLED,
                "Yêu cầu thanh toán tiền mặt đã bị hủy",
                contribution.getContributor().getDisplayName()
                        + " đã hủy yêu cầu thanh toán tiền mặt cho khoản đóng góp "
                        + contribution.getCampaign().getName() + ".",
                NotificationResourceType.CONTRIBUTION_CAMPAIGN,
                contribution.getCampaign().getId()
        );
    }

    @Transactional(readOnly = true)
    public boolean hasPendingPayment(Long contributionId) {
        return paymentRepository.existsByContribution_IdAndStatus(
                contributionId,
                PaymentStatus.PENDING
        );
    }


    /**
     * Hủy order SePay đang chờ và xác minh lại kết quả.
     *
     * @return true nếu order đã CAPTURED và Payment đã được xác nhận.
     *         false nếu order đã CANCELLED hoặc không còn tồn tại.
     */
    private boolean cancelSePayOrderForRetry(Payment payment) {
        RestClientException cancelException = null;

        try {
            sePayOrderApiClient.cancelOrder(
                    payment.getPaymentReference()
            );
        } catch (RestClientException ex) {
            cancelException = ex;
        }

        // Luôn truy vấn lại để xác minh kết quả hủy.
        Optional<SePayOrderDetailResponse.Data> latestResult =
                sePayOrderApiClient.findOrderDetail(
                        payment.getPaymentReference()
                );

        if (latestResult.isEmpty()) {
            // Chỉ an toàn nếu findOrderDetail chỉ trả empty khi HTTP 404.
            return false;
        }

        SePayOrderDetailResponse.Data latest = latestResult.get();

        if (!payment.getPaymentReference().equals(latest.orderInvoiceNumber())) {
            log.error(
                    "[PAYMENT-RETRY] Mã hóa đơn SePay không khớp sau khi hủy. paymentId={}, expectedReference={}, actualReference={}",
                    payment.getId(),
                    payment.getPaymentReference(),
                    latest.orderInvoiceNumber()
            );

            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_PROVIDER_MISMATCH
            );
        }

        String latestStatus = latest.orderStatus();

        if (SePayConstants.ORDER_STATUS_CAPTURED.equals(latestStatus)) {
            confirmCapturedOrderFromRetry(payment, latest);
            return true;
        }

        if (SePayConstants.ORDER_STATUS_CANCELLED.equals(latestStatus)) {
            return false;
        }

        log.warn(
                "[PAYMENT-RETRY] Không xác minh được order đã hủy. paymentId={}, paymentReference={}, orderStatus={}, cancelFailed={}",
                payment.getId(),
                payment.getPaymentReference(),
                latestStatus,
                cancelException != null
        );

        throw new BusinessException(
                BusinessErrorCode.PAYMENT_RETRY_NOT_POSSIBLE
        );
    }

    /**
     * Order đã CAPTURED: dùng lại luồng xác nhận online hiện có.
     */
    private void confirmCapturedOrderFromRetry(
            Payment payment,
            SePayOrderDetailResponse.Data order
    ) {
        SePayOrderDetailResponse.Transaction transaction =
                order.transactions() == null
                        ? null
                        : order.transactions()
                        .stream()
                        .filter(item -> item != null
                                && SePayConstants.TRANSACTION_TYPE_PAYMENT.equals(item.transactionType())
                                && SePayConstants.TRANSACTION_STATUS_APPROVED.equals(item.transactionStatus()))
                        .findFirst()
                        .orElse(null);

        if (transaction == null
                || transaction.transactionId() == null
                || transaction.transactionId().isBlank()) {
            log.warn(
                    "[PAYMENT-RETRY] Order CAPTURED nhưng chưa có giao dịch PAYMENT hợp lệ. paymentId={}, paymentReference={}",
                    payment.getId(),
                    payment.getPaymentReference()
            );

            throw new BusinessException(
                    BusinessErrorCode.PAYMENT_NOT_CONFIRMABLE
            );
        }

        paymentConfirmationService.confirmOnline(
                PaymentConfirmationService.Source.USER_RETRY,
                payment.getPaymentReference(),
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

    /**
     * Kết thúc Payment PENDING cũ khi người dùng yêu cầu tạo attempt mới.
     */
    private void cancelOldPaymentForRetry(
            Payment payment,
            User actor
    ) {
        if (payment.getStatus() != PaymentStatus.PENDING) {
            return;
        }

        payment.setStatus(PaymentStatus.CANCELLED);

        auditRecordService.record(
                actor,
                AuditAction.PAYMENT_CANCELLED,
                AuditTargetType.PAYMENT,
                payment.getId(),
                new AuditTargetSnapshot(
                        payment.getPaymentReference(),
                        actor.getEmail(),
                        PaymentStatus.CANCELLED.name()
                ),
                "Thay thế bằng Payment Attempt mới.",
                Map.of(
                        "paymentStatus", Map.of(
                                "before", PaymentStatus.PENDING.name(),
                                "after", PaymentStatus.CANCELLED.name()
                        ),
                        "reason", "RETRY"
                )
        );
    }

    private String generatePaymentReference() {
        return "PAY-" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .toUpperCase();
    }

    private PaymentResponse toPaymentResponse(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getContribution().getId(),
                payment.getAmount(),
                payment.getPaymentMethod(),
                payment.getStatus(),
                payment.getPaymentReference(),
                payment.getCreatedAt()
        );
    }

    private PaymentDetailResponse toPaymentDetailResponse(Payment payment) {
        Contribution contribution = payment.getContribution();

        return new PaymentDetailResponse(
                payment.getId(),
                contribution.getId(),
                payment.getAmount(),
                payment.getPaymentMethod(),
                payment.getStatus(),
                payment.getPaymentReference(),
                payment.getCreatedAt(),
                payment.getConfirmedAt(),
                toConfirmerSummary(payment.getConfirmedBy()),
                toContributionSummary(contribution)
        );
    }

    private ConfirmerSummary toConfirmerSummary(User confirmer) {
        if (confirmer == null) {
            return null;
        }

        return new ConfirmerSummary(
                confirmer.getId(),
                confirmer.getDisplayName(),
                avatarUrlResolver.resolve(confirmer)
        );
    }

    private ContributionSummary toContributionSummary(Contribution contribution) {
        return new ContributionSummary(
                contribution.getCampaign().getId(),
                contribution.getCampaign().getName()
        );
    }
}
