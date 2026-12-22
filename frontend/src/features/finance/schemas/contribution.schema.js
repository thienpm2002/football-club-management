import { z } from 'zod'

export const createContributionSchema = z.object({
  amount: z
    .number({
      error: 'Vui lòng nhập số tiền đóng góp.',
    })
    .int('Số tiền phải là số nguyên.')
    .min(10000, 'Số tiền đóng góp tối thiểu là 10.000 VND.'),

  note: z
    .string()
    .max(500, 'Ghi chú không được vượt quá 500 ký tự.')
    .transform((value) => value.trim()),
})

export const updateContributionSchema = z.object({
  amount: z
    .number({
      message: 'Vui lòng nhập số tiền đóng góp.',
    })
    .int('Số tiền phải là số nguyên.')
    .min(10000, 'Số tiền tối thiểu là 10.000 VND.'),

  note: z
    .string()
    .max(500, 'Ghi chú không được vượt quá 500 ký tự.')
    .transform((value) => value.trim()),
})

export const cancelContributionSchema = z.object({
  cancellationReason: z
    .string()
    .max(500, 'Lý do hủy không được vượt quá 500 ký tự.')
    .transform((value) => value.trim()),
})