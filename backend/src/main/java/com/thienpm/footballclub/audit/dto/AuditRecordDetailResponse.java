package com.thienpm.footballclub.audit.dto;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;

import java.time.LocalDateTime;
import java.util.Map;

public record AuditRecordDetailResponse(
        Long id,
        AuditAction action,
        AuditTargetType targetType,
        Long targetId,
        AuditActorResponse actor,
        AuditTargetResponse target,
        String reason,
        Map<String, Object> changeSummary,
        LocalDateTime occurredAt
) {
}
