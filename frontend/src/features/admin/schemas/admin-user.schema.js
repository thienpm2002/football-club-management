import { z } from 'zod'

export const changeAccountStatusSchema = z
  .object({
    accountStatus: z.enum([
      'ACTIVE',
      'LOCKED',
      'DISABLED',
      'ANONYMIZED',
    ]),
    reason: z
      .string()
      .max(500, 'Lý do không được vượt quá 500 ký tự'),
    understood: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (
      values.accountStatus === 'ANONYMIZED' &&
      !values.understood
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['understood'],
        message: 'Bạn cần xác nhận trước khi ẩn danh tài khoản',
      })
    }
  })
