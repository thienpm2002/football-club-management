package com.thienpm.footballclub.membership.dto.membershipRequest;

import jakarta.validation.constraints.Size;

public record RejectMembershipRequest(

        @Size(max = 500, message = "Lý do từ chối không được vượt quá 500 ký tự.")
        String reason

) {
}
