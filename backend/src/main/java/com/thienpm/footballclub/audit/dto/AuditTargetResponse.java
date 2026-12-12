package com.thienpm.footballclub.audit.dto;

public record AuditTargetResponse(
        Long id,
        String displayName,
        String email,
        String status
) {
}
