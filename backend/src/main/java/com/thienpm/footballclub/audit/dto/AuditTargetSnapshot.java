package com.thienpm.footballclub.audit.dto;

public record AuditTargetSnapshot(
        String displayName,
        String email,
        String status
) {
}
