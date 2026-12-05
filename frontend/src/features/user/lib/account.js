// Hằng số + hàm thuần cho trang Tài khoản.

export const ACCOUNT_TAB_VALUES = ['profile', 'avatar', 'security']
export const DEFAULT_ACCOUNT_TAB = 'profile'

export const AVATAR_MAX_MB = 2
export const AVATAR_MAX_BYTES = AVATAR_MAX_MB * 1024 * 1024
export const AVATAR_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Trả về câu báo lỗi, hoặc '' nếu ảnh hợp lệ.
export function validateAvatarFile(file) {
  if (!AVATAR_ACCEPTED_TYPES.includes(file.type)) return 'Chỉ chấp nhận ảnh JPG, PNG hoặc WebP'
  if (file.size > AVATAR_MAX_BYTES) return `Dung lượng ảnh tối đa ${AVATAR_MAX_MB}MB`
  return ''
}