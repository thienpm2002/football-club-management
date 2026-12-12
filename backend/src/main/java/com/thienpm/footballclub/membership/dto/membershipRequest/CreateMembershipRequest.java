package com.thienpm.footballclub.membership.dto.membershipRequest;

import jakarta.validation.constraints.Size;

public record CreateMembershipRequest(

        @Size(max = 1000, message = "Lời nhắn không được vượt quá 1000 ký tự")
        String message

) {
}
