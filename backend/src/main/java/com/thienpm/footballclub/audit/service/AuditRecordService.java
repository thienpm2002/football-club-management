package com.thienpm.footballclub.audit.service;

import com.thienpm.footballclub.audit.dto.*;
import com.thienpm.footballclub.audit.entity.AuditRecord;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.repository.AuditRecordRepository;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AuditRecordService {

    private final AuditRecordRepository auditRecordRepository;

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id",
            "action",
            "occurredAt"
    );

    // --------------------------------------------------
    // RECORD
    // --------------------------------------------------

    @Transactional
    public void record(
            User actor,
            AuditAction action,
            AuditTargetType targetType,
            Long targetId,
            AuditTargetSnapshot targetSnapshot,
            String reason,
            Map<String, Object> changeSummary
    ) {
        AuditRecord auditRecord = new AuditRecord();

        auditRecord.setActor(actor);
        auditRecord.setAction(action);
        auditRecord.setTargetType(targetType);
        auditRecord.setTargetId(targetId);

        if (targetSnapshot != null) {
            auditRecord.setTargetDisplayName(
                    targetSnapshot.displayName()
            );
            auditRecord.setTargetEmail(
                    targetSnapshot.email()
            );
            auditRecord.setTargetStatus(
                    targetSnapshot.status()
            );
        }

        auditRecord.setReason(reason);
        auditRecord.setChangeSummary(changeSummary);

        auditRecordRepository.save(auditRecord);
    }

    // --------------------------------------------------
    // GET LIST
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public Page<AuditRecordResponse> getAuditRecords(
            AuditRecordPaginationRequest request
    ) {
        Pageable pageable = PaginationHelper.toPageable(
                request,
                ALLOWED_SORT_FIELDS
        );

        String keyword = request.getKeyword();

        if (keyword != null) {
            keyword = keyword.trim();

            if (keyword.isEmpty()) {
                keyword = null;
            }
        }

        LocalDateTime fromDate = request.getFromDate() == null
                ? null
                : request.getFromDate().atStartOfDay();

        LocalDateTime toDateExclusive = request.getToDate() == null
                ? null
                : request.getToDate().plusDays(1).atStartOfDay();

        Page<AuditRecord> auditPage =
                auditRecordRepository.findAllWithFilters(
                        keyword,
                        request.getAction(),
                        request.getTargetType(),
                        request.getTargetId(),
                        fromDate,
                        toDateExclusive,
                        pageable
                );

        return auditPage.map(this::toAuditRecordResponse);
    }

    // --------------------------------------------------
    // GET DETAIL
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public AuditRecordDetailResponse getAuditRecordById(Long auditId) {
        AuditRecord record = auditRecordRepository
                .findWithActorById(auditId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.AUDIT_RECORD_NOT_FOUND
                ));

        return new AuditRecordDetailResponse(
                record.getId(),
                record.getAction(),
                record.getTargetType(),
                record.getTargetId(),
                toActorResponse(record.getActor()),
                toTargetResponse(record),
                record.getReason(),
                record.getChangeSummary(),
                record.getOccurredAt()
        );
    }

    // --------------------------------------------------
    // MAPPERS
    // --------------------------------------------------

    private AuditRecordResponse toAuditRecordResponse(
            AuditRecord record
    ) {
        return new AuditRecordResponse(
                record.getId(),
                record.getAction(),
                record.getTargetType(),
                record.getTargetId(),
                toActorResponse(record.getActor()),
                toTargetResponse(record),
                record.getOccurredAt()
        );
    }

    private AuditActorResponse toActorResponse(User user) {
        if (user == null) {
            return null;
        }

        return new AuditActorResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getAvatarUrl()
        );
    }

    private AuditTargetResponse toTargetResponse(
            AuditRecord record
    ) {
        return new AuditTargetResponse(
                record.getTargetId(),
                record.getTargetDisplayName(),
                record.getTargetEmail(),
                record.getTargetStatus()
        );
    }
}