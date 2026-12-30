import { z } from 'zod'

function isValidDateTime(value) {
  return Number.isFinite(new Date(value).getTime())
}

export const managerEventSchema = z.object({
  name: z.string()
    .trim()
    .min(1, 'Vui lòng nhập tên sự kiện.')
    .max(150, 'Tên sự kiện tối đa 150 ký tự.'),

  description: z.string()
    .max(5000, 'Mô tả tối đa 5000 ký tự.')
    .default(''),

  location: z.string()
    .max(255, 'Địa điểm tối đa 255 ký tự.')
    .default(''),

  startAt: z.string()
    .min(1, 'Vui lòng chọn thời gian bắt đầu.')
    .refine(isValidDateTime, 'Thời gian bắt đầu không hợp lệ.'),

  endAt: z.string()
    .optional()
    .default('')
    .refine(
      (value) => !value || isValidDateTime(value),
      'Thời gian kết thúc không hợp lệ.',
    ),
}).superRefine((values, ctx) => {
  if (
    values.endAt &&
    new Date(values.endAt).getTime() <
      new Date(values.startAt).getTime()
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['endAt'],
      message: 'Thời gian kết thúc không được trước thời gian bắt đầu.',
    })
  }
})

export const managerEventDefaults = {
  name: '',
  description: '',
  location: '',
  startAt: '',
  endAt: '',
}
