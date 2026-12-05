package com.thienpm.footballclub.audit.dto;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;

import java.time.LocalDateTime;

public record AuditRecordResponse(
        Long id,
        AuditAction action,
        AuditTargetType targetType,
        Long targetId,
        AuditActorResponse actor,
        AuditTargetResponse target,
        LocalDateTime occurredAt
) {
}
