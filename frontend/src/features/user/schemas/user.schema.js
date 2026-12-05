import { z } from 'zod'

// ========================
// Update Profile Schema
// ========================

export const updateProfileSchema = z.object({
  newDisplayName: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập họ và tên')
    .max(50, 'Họ và tên tối đa 50 ký tự'),

  newPhone: z
    .string()
    .trim()
    .max(20, 'Số điện thoại không hợp lệ')
    .regex(/^[0-9+\-().\s]*$/, 'Số điện thoại không hợp lệ')
    .optional(),
})

// ========================
// Change Password Schema
// ========================

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Vui lòng nhập mật khẩu hiện tại'),

    newPassword: z
      .string()
      .min(1, 'Vui lòng nhập mật khẩu mới')
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),

    confirmPassword: z
      .string()
      .min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  })