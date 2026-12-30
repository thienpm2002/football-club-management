import { z } from 'zod'
import {
  ACCEPTED_UPLOAD_TYPES,
  ACCEPTED_VIDEO_TYPES,
  IMAGE_MAX_BYTES,
  IMAGE_MAX_MB,
  MAX_UPLOAD_FILES,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_MB,
  getMediaKind,
} from '@/features/media/lib/media'

const isFile = (value) => value instanceof File

// ========================
// Upload Media Schema
// ========================

// videoOnly: tải từ trận đấu thì chỉ nhận video.
// items: danh sách { id, file, title } - mỗi tệp một dòng, tiêu đề riêng.
export function createUploadMediaSchema({ videoOnly = false } = {}) {
  const accepted = videoOnly ? ACCEPTED_VIDEO_TYPES : ACCEPTED_UPLOAD_TYPES

  const itemSchema = z.object({
    id: z.string(),

    file: z
      .custom(isFile, 'Tệp không hợp lệ')
      .refine(
        (file) => !isFile(file) || accepted.includes(file.type),
        videoOnly ? 'Chỉ hỗ trợ video MP4, MOV hoặc WebM' : 'Chỉ hỗ trợ JPG, PNG, WebP, MP4, MOV hoặc WebM',
      )
      .refine(
        (file) => !isFile(file) || getMediaKind(file) !== 'IMAGE' || file.size <= IMAGE_MAX_BYTES,
        `Ảnh tối đa ${IMAGE_MAX_MB}MB`,
      )
      .refine(
        (file) => !isFile(file) || getMediaKind(file) !== 'VIDEO' || file.size <= VIDEO_MAX_BYTES,
        `Video tối đa ${VIDEO_MAX_MB}MB`,
      ),

    title: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tiêu đề')
      .max(120, 'Tiêu đề tối đa 120 ký tự'),
  })

  return z.object({
    items: z
      .array(itemSchema)
      .min(1, videoOnly ? 'Vui lòng chọn video' : 'Vui lòng chọn ảnh hoặc video')
      .max(MAX_UPLOAD_FILES, `Chỉ được tải tối đa ${MAX_UPLOAD_FILES} tệp mỗi lần`),

    visibility: z.enum(['PUBLIC', 'PRIVATE']),

    eventId: z.string().optional(),

    description: z
      .string()
      .trim()
      .max(500, 'Mô tả tối đa 500 ký tự')
      .optional(),
  })
}

export const updateMediaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tiêu đề')
    .max(120, 'Tiêu đề tối đa 120 ký tự'),

  description: z
    .string()
    .trim()
    .max(500, 'Mô tả tối đa 500 ký tự')
    .optional(),
})