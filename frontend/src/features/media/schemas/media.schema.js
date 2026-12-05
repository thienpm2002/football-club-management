import { z } from 'zod'
import { ACCEPTED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from '@/features/media/lib/media'

const isFile = (value) => value instanceof File

// ========================
// Upload Media Schema
// ========================

export const uploadMediaSchema = z.object({
  file: z
    .custom(isFile, 'Vui lòng chọn ảnh hoặc video')
    .refine((file) => !isFile(file) || ACCEPTED_UPLOAD_TYPES.includes(file.type), 'Chỉ hỗ trợ định dạng JPG, PNG hoặc MP4')
    .refine((file) => !isFile(file) || file.size <= MAX_UPLOAD_BYTES, `Dung lượng tối đa ${MAX_UPLOAD_MB}MB`),

  title: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tiêu đề')
    .max(120, 'Tiêu đề tối đa 120 ký tự'),

  eventId: z.string().optional(),

  description: z
    .string()
    .trim()
    .max(500, 'Mô tả tối đa 500 ký tự')
    .optional(),
})