package com.thienpm.footballclub.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifyEmailRequest(

        @NotBlank(message = "Token đặt lại mật khẩu không được để trống.")
        String token

) {}
