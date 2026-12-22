package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.UniqueConstraintViolations;
import com.thienpm.footballclub.finance.constant.FinanceConstraints;
import com.thienpm.footballclub.finance.dto.openingbalance.CancelOpeningBalanceRequest;
import com.thienpm.footballclub.finance.dto.openingbalance.CreateOpeningBalanceRequest;
import com.thienpm.footballclub.finance.dto.openingbalance.OpeningBalanceResponse;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class OpeningBalanceService {

    private static final String AUDIT_LABEL = "Số dư đầu kỳ";

    private final ContributionRepository contributionRepository;
    private final FinanceAccessPolicy accessPolicy;
    private final AuditRecordService auditRecordService;
    private final EntityManager entityManager;

    /** Số dư đầu kỳ đang có hiệu lực, hoặc null nếu chưa có. */
    @Transactional(readOnly = true)
    public OpeningBalanceResponse getCurrent(Long userId) {
        accessPolicy.requireViewer(userId);

        return contributionRepository
                .findFirstByContributionTypeAndStatus(
                        ContributionType.OPENING_BALANCE,
                        ContributionStatus.CONFIRMED
                )
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional
    public OpeningBalanceResponse create(
            Long managerId,
            CreateOpeningBalanceRequest request
    ) {
        User manager = accessPolicy.requireManager(managerId);

        if (contributionRepository.existsByContributionTypeAndStatus(
                ContributionType.OPENING_BALANCE,
                ContributionStatus.CONFIRMED
        )) {
            log.warn("[OPENING-BALANCE] Từ chối tạo: đã có số dư đầu kỳ. managerId={}",
                    managerId);
            throw new BusinessException(
                    BusinessErrorCode.OPENING_BALANCE_ALREADY_EXISTS
            );
        }

        Contribution balance = new Contribution();
        balance.setCreatedBy(manager);
        balance.setContributionType(ContributionType.OPENING_BALANCE);
        balance.setAmount(request.amount());
        balance.setStatus(ContributionStatus.CONFIRMED);
        balance.setNote(normalize(request.note()));
        balance.setConfirmedAt(LocalDateTime.now());
        // campaign và contributor để trống theo ràng buộc chk_contributions_type_references

        try {
            contributionRepository.saveAndFlush(balance);
        } catch (DataIntegrityViolationException exception) {
            // Hai request đồng thời: ràng buộc DB chặn bản thứ hai.
            if (UniqueConstraintViolations.isViolationOf(
                    exception,
                    FinanceConstraints.UK_CONTRIBUTIONS_ONE_ACTIVE_OPENING_BALANCE
            )) {
                log.warn("[OPENING-BALANCE] Tạo trùng do tranh chấp đồng thời. managerId={}",
                        managerId);
                throw new BusinessException(
                        BusinessErrorCode.OPENING_BALANCE_ALREADY_EXISTS
                );
            }

            throw exception;
        }

        entityManager.refresh(balance);

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("amount", balance.getAmount());
        if (balance.getNote() != null) {
            details.put("note", balance.getNote());
        }

        auditRecordService.record(
                manager,
                AuditAction.OPENING_BALANCE_CREATED,
                AuditTargetType.CONTRIBUTION,
                balance.getId(),
                new AuditTargetSnapshot(
                        AUDIT_LABEL,
                        null,
                        ContributionStatus.CONFIRMED.name()
                ),
                null,
                details
        );

        log.info("[OPENING-BALANCE] Tạo số dư đầu kỳ. contributionId={}, managerId={}, amount={}",
                balance.getId(), managerId, balance.getAmount());

        return toResponse(balance);
    }

    @Transactional
    public OpeningBalanceResponse cancel(
            Long managerId,
            Long contributionId,
            CancelOpeningBalanceRequest request
    ) {
        User manager = accessPolicy.requireManager(managerId);

        Contribution balance = contributionRepository
                .findByIdAndTypeForUpdate(
                        contributionId,
                        ContributionType.OPENING_BALANCE
                )
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.OPENING_BALANCE_NOT_FOUND
                ));

        if (balance.getStatus() != ContributionStatus.CONFIRMED) {
            log.warn("[OPENING-BALANCE] Từ chối hủy: trạng thái không hợp lệ. contributionId={}, status={}",
                    contributionId, balance.getStatus());
            throw new BusinessException(
                    BusinessErrorCode.OPENING_BALANCE_NOT_CANCELLABLE
            );
        }

        String reason = request.reason().trim();

        balance.setStatus(ContributionStatus.CANCELLED);
        balance.setCancellationReason(reason);

        auditRecordService.record(
                manager,
                AuditAction.OPENING_BALANCE_CANCELLED,
                AuditTargetType.CONTRIBUTION,
                balance.getId(),
                new AuditTargetSnapshot(
                        AUDIT_LABEL,
                        null,
                        ContributionStatus.CANCELLED.name()
                ),
                reason,
                Map.of(
                        "amount", balance.getAmount(),
                        "status", Map.of(
                                "before", ContributionStatus.CONFIRMED.name(),
                                "after", ContributionStatus.CANCELLED.name()
                        )
                )
        );

        log.warn("[OPENING-BALANCE] Hủy số dư đầu kỳ. contributionId={}, managerId={}, amount={}",
                balance.getId(), managerId, balance.getAmount());

        return toResponse(balance);
    }

    private String normalize(String note) {
        if (note == null || note.isBlank()) {
            return null;
        }

        return note.trim();
    }

    private OpeningBalanceResponse toResponse(Contribution balance) {
        return new OpeningBalanceResponse(
                balance.getId(),
                balance.getAmount(),
                balance.getNote(),
                balance.getStatus(),
                balance.getCancellationReason(),
                balance.getCreatedBy().getDisplayName(),
                balance.getCreatedAt(),
                balance.getConfirmedAt()
        );
    }
}
