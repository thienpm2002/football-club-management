package com.thienpm.footballclub.audit.dto;

public record AuditActorResponse(
        Long id,
        String displayName,
        String email,
        String avatarUrl
) {
}
