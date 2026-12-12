package com.thienpm.footballclub.membership.dto.membershipRequest;

public record SenderResponse(
        Long id,
        String displayName,
        String email,
        String avatarUrl
) {
}
