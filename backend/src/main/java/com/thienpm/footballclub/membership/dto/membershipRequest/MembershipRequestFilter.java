package com.thienpm.footballclub.membership.dto.membershipRequest;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MembershipRequestFilter extends PaginationRequest {
    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private MembershipRequestStatus status;
}
