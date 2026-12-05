package com.thienpm.footballclub.auth.dto;

public record RegisterResponse(
        String email,
        long verificationExpiresIn,  // Thời hạn token, tính bằng giây
        long resendAvailableIn // Thời gian còn phải chờ trước khi gửi lại
) {
}
