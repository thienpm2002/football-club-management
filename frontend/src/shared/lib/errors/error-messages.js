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

  // Event
  EVENT_NOT_FOUND: 'Sự kiện này không tồn tại hoặc đã bị gỡ.',
  EVENT_NOT_EDITABLE: 'Sự kiện không còn cho phép chỉnh sửa.',
  EVENT_NOT_CANCELLABLE: 'Sự kiện không thể hủy ở trạng thái hiện tại.',
  EVENT_NOT_COMPLETABLE: 'Chỉ có thể hoàn thành sự kiện đang diễn ra.',
  EVENT_HAS_SCHEDULED_MATCHES: 'Còn trận chưa kết thúc. Hãy nhập tỷ số hoặc hủy trận trước.',
  EVENT_CLOSED_FOR_MATCHES: 'Sự kiện đã đóng, không thể thay đổi trận đấu.',
  EVENT_COVER_INVALID: 'Chỉ ảnh công khai, đang hiển thị và thuộc sự kiện này mới đặt được làm ảnh bìa.',
  MATCH_NOT_FOUND: 'Không tìm thấy trận đấu.',
  MATCH_NOT_EDITABLE: 'Chỉ có thể sửa trận chưa kết thúc.',
  MATCH_NOT_CANCELLABLE: 'Chỉ có thể hủy trận chưa kết thúc.',
  MATCH_RESULT_NOT_UPDATABLE: 'Không thể nhập tỷ số cho trận đã hủy hoặc chưa bắt đầu.',
  MATCH_TIME_OUT_OF_EVENT: 'Giờ trận đấu phải nằm trong thời gian của sự kiện.',
  MATCH_TEAMS_MUST_DIFFER: 'Hai đội thi đấu phải khác nhau.',

  // Media
  MEDIA_NOT_FOUND: 'Không tìm thấy ảnh hoặc video.',
  MEDIA_INVALID_TYPE: 'Định dạng tệp không được hỗ trợ.',
  MEDIA_TOO_LARGE: 'Tệp vượt quá dung lượng cho phép.',
  MEDIA_CONTEXT_INVALID: 'Sự kiện hoặc trận đấu gắn kèm không hợp lệ.',
  MEDIA_TOO_MANY_PENDING: 'Bạn đang có quá nhiều tệp chờ tải lên. Vui lòng thử lại sau.',
  MEDIA_NOT_READY: 'Tệp chưa tải lên xong.',
  MEDIA_NOT_HIDEABLE: 'Tệp này không thể ẩn.',
  MEDIA_NOT_RESTORABLE: 'Tệp này không thể hiện lại.',
  MEDIA_NOT_HERO_ELIGIBLE: 'Chỉ ảnh công khai đang hiển thị mới đặt được làm ảnh trang chủ.',
  MEDIA_MATCH_NOT_COMPLETED: 'Chỉ trận đấu đã kết thúc mới được tải video lên.',
  MEDIA_MATCH_VIDEO_ONLY: 'Chỉ video mới được gắn vào trận đấu. Ảnh hãy gắn vào sự kiện.',

  // Comment
  COMMENT_NOT_FOUND: 'Không tìm thấy bình luận.',
  COMMENT_MEMBERS_ONLY: 'Chỉ thành viên CLB mới được bình luận.',
  COMMENT_MEDIA_NOT_SUPPORTED: 'Chỉ video của trận đấu mới có bình luận.',
  COMMENT_NOT_HIDEABLE: 'Chỉ có thể ẩn bình luận đang hiển thị.',
  COMMENT_NOT_RESTORABLE: 'Chỉ có thể khôi phục bình luận đang bị ẩn.',
  INVALID_COMMENT_CURSOR: 'Không thể tải thêm bình luận. Vui lòng tải lại trang.',
  
  // Rate limiting
  TOO_MANY_REQUESTS: 'Bạn đã thực hiện quá nhiều yêu cầu. Vui lòng thử lại sau.',

  // Validation / server
  VALIDATION_ERROR: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
  INTERNAL_SERVER_ERROR: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',

}

export const VALIDATION_ERROR_MESSAGES = {
  REQUIRED: 'Vui lòng nhập thông tin này.',
  INVALID_FORMAT: 'Định dạng không hợp lệ.',
  INVALID_LENGTH: 'Độ dài không hợp lệ.',
  OUT_OF_RANGE: 'Giá trị nằm ngoài phạm vi cho phép.',
  INVALID_VALUE: 'Giá trị không hợp lệ.',
  INVALID_TYPE: 'Kiểu dữ liệu không hợp lệ.',
}
