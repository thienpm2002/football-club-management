package com.thienpm.footballclub.common.enums;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public enum BusinessErrorCode {

    // Authentication
    INVALID_CREDENTIALS(
            HttpStatus.UNAUTHORIZED,
            "INVALID_CREDENTIALS",
            "Email hoặc mật khẩu không chính xác."
    ),
    EMAIL_NOT_VERIFIED(
            HttpStatus.FORBIDDEN,
            "EMAIL_NOT_VERIFIED",
            "Email của bạn chưa được xác minh."
    ),
    ACCOUNT_DISABLED(
            HttpStatus.FORBIDDEN,
            "ACCOUNT_DISABLED",
            "Tài khoản của bạn đã bị vô hiệu hóa."
    ),
    INVALID_REFRESH_TOKEN(
            HttpStatus.UNAUTHORIZED,
            "INVALID_REFRESH_TOKEN",
            "Phiên đăng nhập không hợp lệ hoặc đã hết hạn."
    ),
    REFRESH_TOKEN_REUSE(
            HttpStatus.UNAUTHORIZED,
            "REFRESH_TOKEN_REUSE",
            "Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại."
    ),
    ACCESS_TOKEN_EXPIRED(
            HttpStatus.UNAUTHORIZED,
            "ACCESS_TOKEN_EXPIRED",
            "Phiên đăng nhập đã hết hạn."
    ),
    INVALID_ACCESS_TOKEN(
            HttpStatus.UNAUTHORIZED,
            "INVALID_ACCESS_TOKEN",
            "Token xác thực không hợp lệ."
    ),
    UNAUTHENTICATED(
            HttpStatus.UNAUTHORIZED,
            "UNAUTHENTICATED",
            "Vui lòng đăng nhập để tiếp tục."
    ),

    // Email verification
    INVALID_EMAIL_VERIFICATION_TOKEN(
            HttpStatus.BAD_REQUEST,
            "INVALID_EMAIL_VERIFICATION_TOKEN",
            "Liên kết xác minh email không hợp lệ."
    ),
    EMAIL_VERIFICATION_TOKEN_EXPIRED(
            HttpStatus.BAD_REQUEST,
            "EMAIL_VERIFICATION_TOKEN_EXPIRED",
            "Liên kết xác minh email đã hết hạn."
    ),
    EMAIL_ALREADY_VERIFIED(
            HttpStatus.CONFLICT,
            "EMAIL_ALREADY_VERIFIED",
            "Email của bạn đã được xác minh."
    ),

    // Password reset
    INVALID_PASSWORD_RESET_TOKEN(
            HttpStatus.BAD_REQUEST,
            "INVALID_PASSWORD_RESET_TOKEN",
            "Liên kết đặt lại mật khẩu không hợp lệ."
    ),
    PASSWORD_RESET_TOKEN_EXPIRED(
            HttpStatus.BAD_REQUEST,
            "PASSWORD_RESET_TOKEN_EXPIRED",
            "Liên kết đặt lại mật khẩu đã hết hạn."
    ),
    INVALID_CURRENT_PASSWORD(
            HttpStatus.BAD_REQUEST,
            "INVALID_CURRENT_PASSWORD",
                    "Mật khẩu hiện tại không chính xác."
    ),
    PASSWORD_UNCHANGED(
            HttpStatus.BAD_REQUEST,
            "PASSWORD_UNCHANGED",
            "Mật khẩu mới phải khác mật khẩu hiện tại."
    ),

    // Rate Limiting
    TOO_MANY_REQUESTS(
            HttpStatus.TOO_MANY_REQUESTS,
            "TOO_MANY_REQUESTS",
            "Bạn đã thực hiện quá nhiều yêu cầu. Vui lòng thử lại sau."
    ),

    // User
    EMAIL_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "EMAIL_ALREADY_EXISTS",
            "Email này đã được đăng ký."
    ),

    // Admin
    INVALID_ACCOUNT_STATUS(
            HttpStatus.BAD_REQUEST,
            "INVALID_ACCOUNT_STATUS",
            "Trạng thái tài khoản không hợp lệ hoặc không được phép chuyển đổi."
    ),
    FORBIDDEN(
            HttpStatus.FORBIDDEN,
            "FORBIDDEN",
            "Bạn không có quyền thực hiện thao tác này."
    ),

    // Storage
    INVALID_FILE(
            HttpStatus.BAD_REQUEST,
            "INVALID_FILE",
            "Tệp tải lên không hợp lệ hoặc bị hỏng."
    ),
    FILE_NOT_UPLOADED(
            HttpStatus.NOT_FOUND,
            "FILE_NOT_UPLOADED",
            "Không tìm thấy file trên kho lưu trữ."
    ),

    // Pagination
    INVALID_SORT_FIELD(
            HttpStatus.BAD_REQUEST,
            "INVALID_SORT_FIELD",
            "Trường sắp xếp không hợp lệ hoặc không được hỗ trợ."
    ),
    INVALID_SORT_DIRECTION(
            HttpStatus.BAD_REQUEST,
            "INVALID_SORT_DIRECTION",
            "Hướng sắp xếp không hợp lệ."
    ),

    // Resource not found
    RESOURCE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "RESOURCE_NOT_FOUND",
            "Không tìm thấy tài nguyên yêu cầu."
    );

    private final HttpStatus status;
    private final String code;
    private final String message;

    BusinessErrorCode(
            HttpStatus status,
            String code,
            String message
    ) {
        this.status = status;
        this.code = code;
        this.message = message;
    }
}


