import { z } from 'zod'

export const managerCancelSchema = z.object({
  reason: z.string()
    .max(500, 'Lý do hủy tối đa 500 ký tự.')
    .transform((value) => value.trim()),
})

export const managerCancelDefaults = {
  reason: '',
}
