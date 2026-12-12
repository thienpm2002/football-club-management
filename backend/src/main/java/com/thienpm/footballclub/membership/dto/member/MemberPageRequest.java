package com.thienpm.footballclub.membership.dto.member;

import com.thienpm.footballclub.common.request.PaginationRequest;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MemberPageRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;
}
