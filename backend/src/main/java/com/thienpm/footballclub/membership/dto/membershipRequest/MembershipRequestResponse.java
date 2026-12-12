package com.thienpm.footballclub.membership.dto.membershipRequest;

import com.thienpm.footballclub.membership.dto.common.ReviewerResponse;
import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;

import java.time.LocalDateTime;

public record MembershipRequestResponse(
        Long id,
        MembershipRequestStatus status,
        String message,
        ReviewerResponse reviewer,
        String rejectionReason,
        LocalDateTime createdAt,
        LocalDateTime reviewedAt
) {
}
