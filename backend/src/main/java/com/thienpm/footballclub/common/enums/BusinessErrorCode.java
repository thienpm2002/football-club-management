
package com.thienpm.footballclub.common.enums;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public enum BusinessErrorCode {

    // Common
    RESOURCE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "RESOURCE_NOT_FOUND",
            "Không tìm thấy tài nguyên yêu cầu."
    ),
    INVALID_REQUEST(
            HttpStatus.BAD_REQUEST,
            "INVALID_REQUEST",
            "Dữ liệu yêu cầu không hợp lệ."
    ),

    // Authentication
    INVALID_CREDENTIALS(
            HttpStatus.UNAUTHORIZED,
            "INVALID_CREDENTIALS",
            "Email hoặc mật khẩu không chính xác."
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

    // Authorization
    FORBIDDEN(
            HttpStatus.FORBIDDEN,
            "FORBIDDEN",
            "Bạn không có quyền thực hiện thao tác này."
    ),

    // Email Verification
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
    EMAIL_NOT_VERIFIED(
            HttpStatus.FORBIDDEN,
            "EMAIL_NOT_VERIFIED",
            "Email của bạn chưa được xác minh."
    ),

    // Password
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

    // User
    USER_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "USER_NOT_FOUND",
            "Không tìm thấy người dùng."
    ),
    EMAIL_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "EMAIL_ALREADY_EXISTS",
            "Email này đã được đăng ký."
    ),
    ACCOUNT_DISABLED(
            HttpStatus.FORBIDDEN,
            "ACCOUNT_DISABLED",
            "Tài khoản của bạn đã bị vô hiệu hóa."
    ),
    INVALID_ACCOUNT_STATUS(
            HttpStatus.BAD_REQUEST,
            "INVALID_ACCOUNT_STATUS",
            "Trạng thái tài khoản không hợp lệ hoặc không được phép chuyển đổi."
    ),

    // Role
    ROLE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "ROLE_NOT_FOUND",
            "Không tìm thấy vai trò."
    ),

    // Membership Request
    MEMBERSHIP_REQUEST_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "MEMBERSHIP_REQUEST_NOT_FOUND",
            "Không tìm thấy yêu cầu tham gia CLB."
    ),
    MEMBERSHIP_REQUEST_ALREADY_PENDING(
            HttpStatus.CONFLICT,
            "MEMBERSHIP_REQUEST_ALREADY_PENDING",
            "Bạn đã có yêu cầu tham gia CLB đang chờ xử lý."
    ),
    MEMBERSHIP_REQUEST_ALREADY_PROCESSED(
            HttpStatus.CONFLICT,
            "MEMBERSHIP_REQUEST_ALREADY_PROCESSED",
            "Yêu cầu tham gia CLB đã được xử lý."
    ),

    // Membership
    MEMBERSHIP_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "MEMBERSHIP_NOT_FOUND",
            "Không tìm thấy thông tin thành viên."
    ),
    USER_ALREADY_ACTIVE_MEMBER(
            HttpStatus.CONFLICT,
            "USER_ALREADY_ACTIVE_MEMBER",
            "Người dùng hiện tại đã tham gia CLB."
    ),

    // Audit
    AUDIT_RECORD_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "AUDIT_RECORD_NOT_FOUND",
            "Không tìm thấy bản ghi nhật ký hoạt động."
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

    // Notification
    NOTIFICATION_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "NOTIFICATION_NOT_FOUND",
            "Không tìm thấy thông báo."
    ),
    INVALID_NOTIFICATION_CURSOR(
            HttpStatus.BAD_REQUEST,
            "INVALID_NOTIFICATION_CURSOR",
            "Cursor thông báo không hợp lệ."
    ),
    INVALID_NOTIFICATION_PAGE_SIZE(
            HttpStatus.BAD_REQUEST,
            "INVALID_NOTIFICATION_PAGE_SIZE",
            "Số lượng thông báo mỗi lần tải phải từ 1 đến 50."
    ),

    // Contribution Campaign
    CONTRIBUTION_CAMPAIGN_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "CONTRIBUTION_CAMPAIGN_NOT_FOUND",
            "Không tìm thấy chiến dịch đóng góp."
    ),
    INVALID_CAMPAIGN_PERIOD(
            HttpStatus.BAD_REQUEST,
            "INVALID_CAMPAIGN_PERIOD",
            "Chiến dịch bổ sung không được khai báo tháng và năm đóng góp."
    ),
    INVALID_END_AT(
            HttpStatus.BAD_REQUEST,
            "INVALID_END_AT",
            "Thời gian kết thúc phải sau hoặc bằng thời gian bắt đầu."
    ),
    CAMPAIGN_MONTH_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "CAMPAIGN_MONTH_ALREADY_EXISTS",
            "Chiến dịch đóng góp định kỳ cho tháng này đã tồn tại."
    ),
    CONTRIBUTION_CAMPAIGN_NOT_EDITABLE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_CAMPAIGN_NOT_EDITABLE",
            "Đợt đóng quỹ không ở trạng thái cho phép chỉnh sửa."
    ),
    CONTRIBUTION_CAMPAIGN_NOT_OPENABLE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_CAMPAIGN_NOT_OPENABLE",
            "Đợt đóng góp không ở trạng thái có thể mở."
    ),
    CONTRIBUTION_CAMPAIGN_NOT_CLOSABLE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_CAMPAIGN_NOT_CLOSABLE",
            "Đợt đóng góp không ở trạng thái có thể đóng."
    ),
    CONTRIBUTION_CAMPAIGN_NOT_CANCELLABLE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_CAMPAIGN_NOT_CANCELLABLE",
            "Đợt đóng góp không thể bị hủy ở trạng thái hiện tại."
    ),
    CONTRIBUTION_CAMPAIGN_NOT_ACTIVE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_CAMPAIGN_NOT_ACTIVE",
            "Đợt đóng góp hiện không còn hoạt động."
    ),

    // Contribution
    CONTRIBUTION_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_ALREADY_EXISTS",
            "Bạn đã tạo khoản đóng góp cho đợt này."
    ),
    CONTRIBUTION_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "CONTRIBUTION_NOT_FOUND",
            "Không tìm thấy khoản đóng góp."
    ),
    CONTRIBUTION_NOT_PENDING(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_NOT_PENDING",
            "Khoản đóng góp không ở trạng thái có thể thanh toán."
    ),
    CONTRIBUTION_NOT_REOPENABLE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_NOT_REOPENABLE",
            "Khoản đóng góp không thể được mở lại."
    ),
    CONTRIBUTION_HAS_PENDING_PAYMENT(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_HAS_PENDING_PAYMENT",
            "Khoản đóng góp vẫn còn giao dịch thanh toán đang chờ xử lý."
    ),
    CONTRIBUTION_NOT_CANCELLABLE(
            HttpStatus.CONFLICT,
            "CONTRIBUTION_NOT_CANCELLABLE",
            "Khoản đóng góp không thể hủy."
    ),

    // Payment
    PAYMENT_ALREADY_PENDING(
            HttpStatus.CONFLICT,
            "PAYMENT_ALREADY_PENDING",
            "Khoản đóng góp đã có một giao dịch thanh toán đang chờ xử lý."
    ),
    PAYMENT_ALREADY_SUCCEEDED(
            HttpStatus.CONFLICT,
            "PAYMENT_ALREADY_SUCCEEDED",
            "Khoản đóng góp đã được thanh toán thành công."
    ),
    PAYMENT_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "PAYMENT_ATTEMPT_ALREADY_EXISTS",
            "Không thể tạo giao dịch thanh toán do đã tồn tại giao dịch tương ứng."
    ),
    PAYMENT_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "PAYMENT_ATTEMPT_NOT_FOUND",
            "Không tìm thấy giao dịch."
    ),
    PAYMENT_NOT_CANCELLABLE(
            HttpStatus.CONFLICT,
            "PAYMENT_ATTEMPT_NOT_CANCELLABLE",
            "Giao dịch thanh toán không thể hủy."
    ),
    PAYMENT_NOT_CONFIRMABLE(
            HttpStatus.CONFLICT,
            "PAYMENT_ATTEMPT_NOT_CONFIRMABLE",
            "Giao dịch thanh toán không thể xác nhận."
    ),


    PAYMENT_IPN_UNAUTHORIZED(
            HttpStatus.UNAUTHORIZED,
            "PAYMENT_IPN_UNAUTHORIZED",
            "IPN secret key không hợp lệ."
    ),
    PAYMENT_IPN_INVALID(
            HttpStatus.BAD_REQUEST,
            "PAYMENT_IPN_INVALID",
            "Dữ liệu IPN không hợp lệ."
    ),
    PAYMENT_PROVIDER_MISMATCH(
            HttpStatus.BAD_REQUEST,
            "PAYMENT_PROVIDER_MISMATCH",
            "Giao dịch không thuộc cổng thanh toán SePay."
    ),
    PAYMENT_AMOUNT_MISMATCH(
            HttpStatus.BAD_REQUEST,
            "PAYMENT_AMOUNT_MISMATCH",
            "Số tiền thanh toán không khớp."
    ),
    PAYMENT_INVALID_AMOUNT(
            HttpStatus.BAD_REQUEST,
            "PAYMENT_INVALID_AMOUNT",
            "Số tiền giao dịch không hợp lệ."
    ),
    PAYMENT_PROVIDER_TRANSACTION_ALREADY_USED(
            HttpStatus.CONFLICT,
            "PAYMENT_PROVIDER_TRANSACTION_ALREADY_USED",
            "Mã giao dịch SePay đã được sử dụng."
    ),
    PAYMENT_CHECKOUT_INVALID_INPUT(
            HttpStatus.BAD_REQUEST,
            "PAYMENT_CHECKOUT_INVALID_INPUT",
            "Thông tin tạo giao dịch thanh toán không hợp lệ."
    ),
    PAYMENT_RETRY_NOT_POSSIBLE(
            HttpStatus.CONFLICT,
            "PAYMENT_RETRY_NOT_POSSIBLE",
            "Không thể tạo lại giao dịch thanh toán ở trạng thái hiện tại."
    ),

    // Expense
    EXPENSE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "EXPENSE_NOT_FOUND",
            "Không tìm thấy khoản chi."
    ),
    EXPENSE_PAYER_INVALID(
            HttpStatus.BAD_REQUEST,
            "EXPENSE_PAYER_INVALID",
            "Người chi phải là thành viên đang hoạt động hoặc quản lý CLB."
    ),
    EXPENSE_EVIDENCE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "EXPENSE_EVIDENCE_NOT_FOUND",
            "Không tìm thấy chứng từ."
    ),
    EXPENSE_EVIDENCE_LIMIT_EXCEEDED(
            HttpStatus.CONFLICT,
            "EXPENSE_EVIDENCE_LIMIT_EXCEEDED",
            "Mỗi khoản chi chỉ được đính kèm tối đa 10 chứng từ."
    ),
    EXPENSE_EVIDENCE_ALREADY_ADDED(
            HttpStatus.CONFLICT,
            "EXPENSE_EVIDENCE_ALREADY_ADDED",
            "Chứng từ này đã được thêm vào khoản chi."
    ),
    EXPENSE_EVIDENCE_INVALID_TYPE(
            HttpStatus.BAD_REQUEST,
            "EXPENSE_EVIDENCE_INVALID_TYPE",
            "Chứng từ chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP."
    ),
    EXPENSE_EVIDENCE_TOO_LARGE(
            HttpStatus.BAD_REQUEST,
            "EXPENSE_EVIDENCE_TOO_LARGE",
            "Mỗi chứng từ không được vượt quá 10 MB."
    ),

    // Opening Balance
    OPENING_BALANCE_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "OPENING_BALANCE_ALREADY_EXISTS",
            "Số dư đầu kỳ đã tồn tại. Hãy hủy khoản hiện tại trước khi tạo lại."
    ),
    OPENING_BALANCE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "OPENING_BALANCE_NOT_FOUND",
            "Không tìm thấy số dư đầu kỳ."
    ),
    OPENING_BALANCE_NOT_CANCELLABLE(
            HttpStatus.CONFLICT,
            "OPENING_BALANCE_NOT_CANCELLABLE",
            "Số dư đầu kỳ không thể hủy ở trạng thái hiện tại."
    ),

    // Rate Limiting
    TOO_MANY_REQUESTS(
            HttpStatus.TOO_MANY_REQUESTS,
            "TOO_MANY_REQUESTS",
            "Bạn đã thực hiện quá nhiều yêu cầu. Vui lòng thử lại sau."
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
