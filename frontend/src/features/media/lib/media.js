// Hằng số + hàm thuần cho Thư viện ảnh/video (MediaPage, các component media, trang video trận đấu).
export const MEDIA_PAGE_SIZE = 9
export const COMMENT_MAX_LENGTH = 2000
export const COMMENT_PAGE_SIZE = 10
// Upload nhiều tệp: tối đa MAX_UPLOAD_FILES tệp/lần, tải song song UPLOAD_CONCURRENCY tệp.
export const MAX_UPLOAD_FILES = 20
export const UPLOAD_CONCURRENCY = 3

export const DEFAULT_MEDIA_TYPE = 'all'
export const DEFAULT_MEDIA_EVENT = 'all'

// Khớp MediaConstraints ở backend.
export const IMAGE_MAX_MB = 10
export const VIDEO_MAX_MB = 100
export const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024
export const VIDEO_MAX_BYTES = VIDEO_MAX_MB * 1024 * 1024

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm']
export const ACCEPTED_UPLOAD_TYPES = [...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_VIDEO_TYPES]

// Loại ở UI (photo/video) -> mediaType của API.
export const MEDIA_TYPE_PARAMS = { photo: 'IMAGE', video: 'VIDEO', match: 'VIDEO' }

export const MEDIA_VISIBILITY_OPTIONS = [
  { value: 'PUBLIC', label: 'Công khai' },
  { value: 'PRIVATE', label: 'Chỉ thành viên CLB' },
]

export function getMediaKind(file) {
  if (ACCEPTED_IMAGE_TYPES.includes(file?.type)) return 'IMAGE'
  if (ACCEPTED_VIDEO_TYPES.includes(file?.type)) return 'VIDEO'
  return null
}

// 75 -> "1:15", 3725 -> "1:02:05"
export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return null

  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = String(total % 60).padStart(2, '0')

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}`
    : `${minutes}:${secs}`
}

export function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// MediaResponse (API) -> item mà các component media đang dùng.
export function mapMediaResponse(media) {
  if (!media) return null

  const isVideo = media.mediaType === 'VIDEO'

  return {
    ...media,
    type: isVideo ? 'video' : 'photo',
    image: isVideo ? media.thumbnailUrl ?? null : media.previewUrl ?? media.url,
    thumbnail: media.thumbnailUrl ?? null,
    videoUrl: isVideo ? media.url : null,
    duration: formatDuration(media.durationSeconds),
    isPrivate: media.visibility === 'PRIVATE',
    isHidden: media.moderationStatus === 'HIDDEN',
  }
}

// Chạy worker cho từng phần tử, tối đa `limit` việc cùng lúc. Worker tự bắt lỗi của mình.
export async function runWithConcurrency(items, limit, worker) {
  let next = 0

  async function run() {
    while (next < items.length) {
      const item = items[next++]
      await worker(item)
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
}

// "tran-chung-ket.final.mp4" -> "tran-chung-ket.final" (dùng làm tiêu đề mặc định)
export function fileTitle(file) {
  return file.name.replace(/\.[^.]+$/, '').slice(0, 120)
}