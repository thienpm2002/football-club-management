export const API_ERROR_MESSAGES = {
  // Common
  RESOURCE_NOT_FOUND: 'Không tìm thấy tài nguyên yêu cầu.',
  ENDPOINT_NOT_FOUND: 'Đường dẫn yêu cầu không tồn tại.',

  // Authentication
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không chính xác.',
  INVALID_REFRESH_TOKEN: 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.',
  REFRESH_TOKEN_REUSE: 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.',
  ACCESS_TOKEN_EXPIRED: 'Phiên đăng nhập đã hết hạn.',
  INVALID_ACCESS_TOKEN: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
  UNAUTHENTICATED: 'Vui lòng đăng nhập để tiếp tục.',

  // Authorization
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',

  // Email
  INVALID_EMAIL_VERIFICATION_TOKEN: 'Liên kết xác minh email không hợp lệ.',
  EMAIL_VERIFICATION_TOKEN_EXPIRED: 'Liên kết xác minh email đã hết hạn.',
  EMAIL_ALREADY_VERIFIED: 'Email của bạn đã được xác minh.',
  EMAIL_NOT_VERIFIED: 'Bạn cần xác minh email trước khi thực hiện thao tác này.',

  // Password
  INVALID_PASSWORD_RESET_TOKEN: 'Liên kết đặt lại mật khẩu không hợp lệ.',
  PASSWORD_RESET_TOKEN_EXPIRED: 'Liên kết đặt lại mật khẩu đã hết hạn.',
  INVALID_CURRENT_PASSWORD: 'Mật khẩu hiện tại không chính xác.',
  PASSWORD_UNCHANGED: 'Mật khẩu mới phải khác mật khẩu hiện tại.',

  // User
  USER_NOT_FOUND: 'Không tìm thấy người dùng.',
  EMAIL_ALREADY_EXISTS: 'Email này đã được đăng ký.',
  ACCOUNT_DISABLED: 'Tài khoản không thể thực hiện thao tác này.',
  INVALID_ACCOUNT_STATUS: 'Trạng thái tài khoản không hợp lệ.',

  // Role
  ROLE_NOT_FOUND: 'Không tìm thấy vai trò.',

  // Membership
  MEMBERSHIP_REQUEST_NOT_FOUND: 'Không tìm thấy yêu cầu tham gia CLB.',
  MEMBERSHIP_REQUEST_ALREADY_PENDING: 'Bạn đã có yêu cầu tham gia CLB đang chờ xử lý.',
  MEMBERSHIP_REQUEST_ALREADY_PROCESSED: 'Yêu cầu tham gia CLB đã được xử lý. Vui lòng tải lại dữ liệu.',
  MEMBERSHIP_NOT_FOUND: 'Không tìm thấy thông tin thành viên.',
  USER_ALREADY_ACTIVE_MEMBER: 'Người dùng hiện tại đã là thành viên CLB.',

  // Audit
  AUDIT_RECORD_NOT_FOUND: 'Không tìm thấy bản ghi nhật ký hoạt động.',

  // Storage
  INVALID_FILE: 'Tệp tải lên không hợp lệ hoặc bị hỏng.',
  FILE_NOT_UPLOADED: 'Không tìm thấy tệp trên kho lưu trữ.',
  STORAGE_ERROR: 'Đã xảy ra lỗi khi xử lý tệp. Vui lòng thử lại.',

  // Pagination
  INVALID_SORT_FIELD: 'Trường sắp xếp không hợp lệ.',
  INVALID_SORT_DIRECTION: 'Hướng sắp xếp không hợp lệ.',

  // Notification
  NOTIFICATION_NOT_FOUND: 'Không tìm thấy thông báo.',
  INVALID_NOTIFICATION_CURSOR: 'Thông tin tải tiếp thông báo không hợp lệ.',
  INVALID_NOTIFICATION_PAGE_SIZE: 'Số lượng thông báo mỗi lần tải không hợp lệ.',

  // Rate limiting
  TOO_MANY_REQUESTS: 'Bạn đã thực hiện quá nhiều yêu cầu. Vui lòng thử lại sau.',

  // Validation / server
  VALIDATION_ERROR: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
  INTERNAL_SERVER_ERROR: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',

  // Frontend synthetic errors
  EVENT_NOT_FOUND: 'Sự kiện này không tồn tại hoặc đã bị gỡ.',
}

export const VALIDATION_ERROR_MESSAGES = {
  REQUIRED: 'Vui lòng nhập thông tin này.',
  INVALID_FORMAT: 'Định dạng không hợp lệ.',
  INVALID_LENGTH: 'Độ dài không hợp lệ.',
  OUT_OF_RANGE: 'Giá trị nằm ngoài phạm vi cho phép.',
  INVALID_VALUE: 'Giá trị không hợp lệ.',
  INVALID_TYPE: 'Kiểu dữ liệu không hợp lệ.',
}
