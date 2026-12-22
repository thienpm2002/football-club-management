import { z } from 'zod'

export const contributionCampaignSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tên đợt đóng góp.')
      .max(150, 'Tên đợt đóng góp không được vượt quá 150 ký tự.'),

    description: z
      .string()
      .max(5000, 'Mô tả không được vượt quá 5000 ký tự.'),

    campaignType: z.enum(['MONTHLY', 'SUPPLEMENTARY'], {
      message: 'Vui lòng chọn loại đợt đóng góp.',
    }),

    periodMonth: z.string(),

    periodYear: z.string(),

    startAt: z
      .string()
      .min(1, 'Vui lòng chọn thời gian bắt đầu.')
      .refine(
        (value) => !Number.isNaN(new Date(value).getTime()),
        'Thời gian bắt đầu không hợp lệ.',
      ),

    endAt: z
      .string()
      .refine(
        (value) =>
          value === '' ||
          !Number.isNaN(new Date(value).getTime()),
        'Thời gian kết thúc không hợp lệ.',
      ),
  })
  .superRefine((values, ctx) => {
    if (values.campaignType === 'MONTHLY') {
      const month = Number(values.periodMonth)
      const year = Number(values.periodYear)

      if (
        !/^\d+$/.test(values.periodMonth) ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['periodMonth'],
          message: 'Tháng đóng góp phải nằm trong khoảng từ 1 đến 12.',
        })
      }

      if (
        !/^\d+$/.test(values.periodYear) ||
        !Number.isInteger(year) ||
        year < 1 ||
        year > 65535
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['periodYear'],
          message: 'Năm đóng góp không hợp lệ.',
        })
      }
    }

    if (
      values.startAt &&
      values.endAt &&
      values.endAt < values.startAt
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: 'Thời gian kết thúc phải sau hoặc bằng thời gian bắt đầu.',
      })
    }
  })
  .transform((values) => {
    const isMonthly = values.campaignType === 'MONTHLY'

    return {
      name: values.name,
      description: values.description.trim() || null,
      campaignType: values.campaignType,

      periodMonth: isMonthly
        ? Number(values.periodMonth)
        : null,

      periodYear: isMonthly
        ? Number(values.periodYear)
        : null,

      startAt: `${values.startAt}:00`,

      endAt: values.endAt
        ? `${values.endAt}:00`
        : null,
    }
  })

export const cancelContributionCampaignSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập lý do hủy đợt đóng góp.')
    .max(500, 'Lý do hủy không được vượt quá 500 ký tự.'),
})