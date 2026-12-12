import { z } from 'zod'

export const createMembershipRequestSchema = z.object({
  message: z
    .string()
    .max(1000, 'Lời nhắn không được vượt quá 1000 ký tự.'),
})