
import { z } from 'zod'

const today = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const expenseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên khoản chi.')
    .max(150, 'Tên khoản chi không được vượt quá 150 ký tự.'),

  description: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mô tả khoản chi.'),

  amount: z
    .string()
    .min(1, 'Vui lòng nhập số tiền.')
    .refine(
      (value) => /^\d+$/.test(value),
      'Số tiền phải là số nguyên.',
    )
    .refine(
      (value) => Number(value) > 0 && Number.isSafeInteger(Number(value)),
      'Số tiền phải lớn hơn 0 và nằm trong giới hạn hợp lệ.',
    ),

  expenseDate: z
    .string()
    .min(1, 'Vui lòng chọn ngày chi.')
    .refine(
      (value) => !Number.isNaN(Date.parse(`${value}T00:00:00`)),
      'Ngày chi không hợp lệ.',
    )
    .refine(
      (value) => value <= today(),
      'Ngày chi không được ở tương lai.',
    ),

  paidById: z
    .string()
    .min(1, 'Vui lòng chọn người thực hiện chi.'),
}).transform((values) => ({
  name: values.name,
  description: values.description,
  amount: Number(values.amount),
  expenseDate: values.expenseDate,
  paidById: Number(values.paidById),
}))
