package com.thienpm.footballclub.membership.dto.membershipRequest;

public record MembershipRequestSummaryResponse(
        long totalMembershipRequests,
        long pendingMembershipRequests,
        long processMembershipRequests
) {
}
