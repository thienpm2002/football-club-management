package com.thienpm.footballclub.membership.dto.common;

public record ReviewerResponse(
        Long id,
        String displayName,
        String email,
        String avatarUrl
) {
}
