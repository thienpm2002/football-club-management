export const API_ERROR_MESSAGES = {
  // Common
  RESOURCE_NOT_FOUND: 'Không tìm thấy tài nguyên yêu cầu.',
  ENDPOINT_NOT_FOUND: 'Đường dẫn yêu cầu không tồn tại.',
  INVALID_REQUEST: 'Dữ liệu yêu cầu không hợp lệ.',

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

  // Finance - Contribution Campaign
  CONTRIBUTION_CAMPAIGN_NOT_FOUND: 'Không tìm thấy đợt đóng góp.',
  INVALID_CAMPAIGN_PERIOD: 'Kỳ đóng góp không hợp lệ.',
  INVALID_END_AT: 'Thời gian kết thúc phải sau hoặc bằng thời gian bắt đầu.',
  CAMPAIGN_MONTH_ALREADY_EXISTS: 'Đợt đóng góp định kỳ cho tháng này đã tồn tại.',
  CONTRIBUTION_CAMPAIGN_NOT_EDITABLE: 'Đợt đóng góp không ở trạng thái cho phép chỉnh sửa.',
  CONTRIBUTION_CAMPAIGN_NOT_OPENABLE: 'Đợt đóng góp không ở trạng thái có thể kích hoạt.',
  CONTRIBUTION_CAMPAIGN_NOT_CLOSABLE: 'Đợt đóng góp không ở trạng thái có thể đóng.',
  CONTRIBUTION_CAMPAIGN_NOT_CANCELLABLE: 'Đợt đóng góp không thể bị hủy ở trạng thái hiện tại.',
  CONTRIBUTION_CAMPAIGN_NOT_ACTIVE: 'Đợt đóng góp hiện không còn hoạt động. Bạn không thể tạo khoản đóng góp lúc này.',

  // Finance - Contribution
  CONTRIBUTION_ALREADY_EXISTS: 'Bạn đã có khoản đóng góp trong đợt này rồi.',
  CONTRIBUTION_NOT_FOUND: 'Không tìm thấy khoản đóng góp.',
  CONTRIBUTION_NOT_REOPENABLE: 'Khoản đóng góp này không ở trạng thái cho phép mở lại.',
  CONTRIBUTION_NOT_PENDING: 'Khoản đóng góp không còn ở trạng thái chờ xử lý. Vui lòng tải lại dữ liệu.',
  CONTRIBUTION_NOT_CANCELLABLE: 'Khoản đóng góp không thể hủy ở trạng thái hiện tại.',
  CONTRIBUTION_HAS_PENDING_PAYMENT: 'Khoản đóng góp đang có giao dịch thanh toán chờ xử lý. Hãy xử lý giao dịch trước khi tiếp tục.',
  
  // Payment
  PAYMENT_NOT_FOUND: 'Không tìm thấy giao dịch thanh toán.',
  PAYMENT_NOT_CANCELLABLE: 'Giao dịch thanh toán này không thể hủy.',
  PAYMENT_ALREADY_EXISTS: 'Khoản đóng góp đã có giao dịch thanh toán.',
  PAYMENT_ALREADY_PENDING: 'Đã tồn tại giao dịch đang chờ xử lý cho khoản đóng góp này.',
  PAYMENT_ALREADY_SUCCEEDED: 'Giao dịch đã được thanh toán thành công.',
  PAYMENT_NOT_CONFIRMABLE: 'Giao dịch chưa đủ điều kiện để xác nhận thanh toán.',
  PAYMENT_INVALID_AMOUNT: 'Số tiền giao dịch không hợp lệ.',
  PAYMENT_PROVIDER_MISMATCH: 'Thông tin giao dịch không khớp với cổng thanh toán.',
  PAYMENT_PROVIDER_TRANSACTION_ALREADY_USED: 'Giao dịch từ cổng thanh toán đã được sử dụng.',
  PAYMENT_RETRY_NOT_POSSIBLE: 'Giao dịch hiện tại không thể thanh toán lại.',
  PAYMENT_CHECKOUT_INVALID_INPUT: 'Thông tin tạo phiên thanh toán không hợp lệ.',
  PAYMENT_IPN_INVALID: 'Thông tin xác nhận giao dịch không hợp lệ.',
  PAYMENT_IPN_UNAUTHORIZED: 'Không thể xác thực thông tin xác nhận từ cổng thanh toán.',


  // Finance - Expense
  EXPENSE_NOT_FOUND: 'Không tìm thấy khoản chi.',
  EXPENSE_PAYER_INVALID: 'Người thực hiện chi không hợp lệ hoặc không còn là thành viên hoạt động.',
  EXPENSE_EVIDENCE_NOT_FOUND: 'Không tìm thấy chứng từ của khoản chi.',
  EXPENSE_EVIDENCE_INVALID_TYPE: 'Chứng từ chỉ hỗ trợ ảnh JPEG, PNG và WebP.',
  EXPENSE_EVIDENCE_TOO_LARGE: 'Dung lượng chứng từ không được vượt quá 10 MB.',
  EXPENSE_EVIDENCE_LIMIT_EXCEEDED: 'Mỗi khoản chi chỉ được có tối đa 10 chứng từ.',
  EXPENSE_EVIDENCE_ALREADY_ADDED: 'Chứng từ này đã được thêm vào khoản chi.',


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
