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
import com.thienpm.footballclub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuditRecordService {

    private final AuditRecordRepository auditRecordRepository;
    private final UserRepository userRepository;

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id",
            "action",
            "occurredAt"
    );

    public void record(
            User actor,
            AuditAction action,
            AuditTargetType targetType,
            Long targetId,
            String reason,
            Map<String, Object> changeSummary
    ) {
        AuditRecord auditRecord = new AuditRecord();

        auditRecord.setActor(actor);
        auditRecord.setAction(action);
        auditRecord.setTargetType(targetType);
        auditRecord.setTargetId(targetId);
        auditRecord.setReason(reason);
        auditRecord.setChangeSummary(changeSummary);

        auditRecordRepository.save(auditRecord);
    }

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
                        AuditTargetType.USER,
                        request.getTargetId(),
                        fromDate,
                        toDateExclusive,
                        pageable
                );

        Set<Long> targetIds = auditPage.getContent().stream()
                .filter(record -> record.getTargetType() == AuditTargetType.USER)
                .map(AuditRecord::getTargetId)
                .collect(Collectors.toSet());

        Map<Long, User> targets = userRepository.findAllById(targetIds)
                .stream()
                .collect(Collectors.toMap(
                        User::getId,
                        Function.identity()
                ));

        return auditPage.map(record ->
                toAuditRecordResponse(record, targets)
        );
    }

    @Transactional(readOnly = true)
    public AuditRecordDetailResponse getAuditRecordById(Long auditId) {
        AuditRecord record = auditRecordRepository.findById(auditId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.RESOURCE_NOT_FOUND));

        User target = null;
        if (record.getTargetType() == AuditTargetType.USER) {
            target = userRepository.findById(record.getTargetId())
                    .orElseThrow(() -> new BusinessException(BusinessErrorCode.RESOURCE_NOT_FOUND));
        }

        return new AuditRecordDetailResponse(
                record.getId(),
                record.getAction(),
                record.getTargetType(),
                record.getTargetId(),
                toActorResponse(record.getActor()),
                toTargetResponse(target),
                record.getReason(),
                record.getChangeSummary(),
                record.getOccurredAt()
        );
    }

    private AuditRecordResponse toAuditRecordResponse(
            AuditRecord record,
            Map<Long, User> targets
    ) {
        User actor = record.getActor();
        User target = record.getTargetType() == AuditTargetType.USER
                ? targets.get(record.getTargetId())
                : null;

        return new AuditRecordResponse(
                record.getId(),
                record.getAction(),
                record.getTargetType(),
                record.getTargetId(),
                toActorResponse(actor),
                toTargetResponse(target),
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

    private AuditTargetResponse toTargetResponse(User user) {
        if (user == null) {
            return null;
        }

        return new AuditTargetResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail()
        );
    }

}
