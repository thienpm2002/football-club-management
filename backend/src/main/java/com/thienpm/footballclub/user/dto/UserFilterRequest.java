package com.thienpm.footballclub.user.dto;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.user.enums.AccountStatus;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private String role;

    private AccountStatus accountStatus;

    private Boolean emailVerified;
}
