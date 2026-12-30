import { z } from 'zod'

export const managerMatchSchema = z.object({
  teamAName: z.string()
    .trim()
    .min(1, 'Vui lòng nhập tên đội A.')
    .max(70, 'Tên đội tối đa 70 ký tự.'),
  teamBName: z.string()
    .trim()
    .min(1, 'Vui lòng nhập tên đội B.')
    .max(70, 'Tên đội tối đa 70 ký tự.'),
  startAt: z.string()
    .min(1, 'Vui lòng chọn thời gian thi đấu.')
    .refine(
      (value) => Number.isFinite(new Date(value).getTime()),
      'Thời gian thi đấu không hợp lệ.',
    ),
  location: z.string()
    .max(255, 'Địa điểm tối đa 255 ký tự.')
    .default(''),
}).superRefine((values, ctx) => {
  if (values.teamAName.toLocaleLowerCase() === values.teamBName.toLocaleLowerCase()) {
    ctx.addIssue({
      code: 'custom',
      path: ['teamBName'],
      message: 'Tên hai đội phải khác nhau.',
    })
  }
})

const score = z.string()
  .trim()
  .regex(/^\d{1,2}$/, 'Nhập tỷ số từ 0 đến 99.')
  .transform(Number)

export const managerMatchResultSchema = z.object({
  teamAScore: score,
  teamBScore: score,
})

export const managerMatchDefaults = {
  teamAName: '',
  teamBName: '',
  startAt: '',
  location: '',
}

export const managerMatchResultDefaults = {
  teamAScore: '',
  teamBScore: '',
}
