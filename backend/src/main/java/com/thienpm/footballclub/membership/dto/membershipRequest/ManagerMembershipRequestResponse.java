package com.thienpm.footballclub.membership.dto.membershipRequest;

import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;

import java.time.LocalDateTime;

public record ManagerMembershipRequestResponse(
        Long id,
        SenderResponse sender,
        MembershipRequestStatus status,
        String message,
        LocalDateTime createdAt
) {
}
