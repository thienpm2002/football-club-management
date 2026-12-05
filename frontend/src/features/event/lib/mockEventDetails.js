// Phần chi tiết (các trận, ảnh) cho từng sự kiện, khóa theo id. Khi có API thì xóa file này:
// endpoint GET /events/:id trả thẳng event kèm matches + gallery.
import { todayAt } from '@/features/event/lib/mockEvents'

const SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
const POSTER =
  'https://images.unsplash.com/photo-1757031298215-5041017293ae?auto=format&fit=crop&w=1200&q=80'

// isClub: true = đội của CLB mình (tô màu chủ đạo).
const CLUB = { name: 'FC Phú Mỹ', shortName: 'TX', isClub: true }

export const MOCK_EVENT_DETAILS = {
  7: {
    matches: [
      {
        id: 'm1',
        order: 1,
        status: 'finished',
        startAt: todayAt('08:00'),
        court: 'Sân 1',
        home: CLUB,
        away: { name: 'FC Anh Em Văn Quán', shortName: 'VQ' },
        score: { home: 3, away: 2 },
        videos: [
          {
            id: 'v1',
            title: 'Video toàn trận',
            description: 'Toàn bộ trận giao hữu FC Thanh Xuân vs FC Anh Em Văn Quán',
            url: SAMPLE_VIDEO,
            poster: POSTER,
          },
          {
            id: 'v2',
            title: 'Video highlight',
            description: 'Tổng hợp các bàn thắng & pha bóng đẹp',
            url: SAMPLE_VIDEO,
            poster: POSTER,
          },
        ],
      },
      {
        id: 'm2',
        order: 2,
        status: 'scheduled',
        startAt: todayAt('13:00'),
        court: 'Sân 1',
        home: CLUB,
        away: { name: 'FC Cựu SV Bách Khoa Hà Nội', shortName: 'BK' },
        score: null,
        videos: [],
      },
      {
        id: 'm3',
        order: 3,
        status: 'cancelled',
        startAt: todayAt('15:00'),
        court: 'Sân 2',
        home: CLUB,
        away: { name: 'FC Bạn Bè', shortName: 'BB' },
        score: null,
        videos: [],
      },
    ],
    gallery: [
      {
        id: 'p1',
        image:
          'https://images.unsplash.com/photo-1770484219470-9079ccb3d91a?auto=format&fit=crop&w=1200&q=80',
        alt: 'Các cầu thủ ăn mừng bàn thắng quyết định',
        label: 'Trận 1',
        tone: 'primary',
        title: 'Ăn mừng bàn thắng quyết định dưới ánh hoàng hôn',
        description: 'Niềm vui rạng rỡ của anh em toàn đội.',
      },
      {
        id: 'p2',
        image:
          'https://images.unsplash.com/photo-1776251280249-9ee4a393747d?auto=format&fit=crop&w=1200&q=80',
        alt: 'Vòng tròn cầu thủ chụm tay trước giờ bóng lăn',
        label: 'Khởi động',
        tone: 'primary',
        title: 'Tinh thần đồng đội - Vòng tròn quyết tâm',
        description: 'Toàn đội chụm tay gắn kết và nhắc nhở tinh thần fair-play trước giờ bóng lăn.',
      },
      {
        id: 'p3',
        image:
          'https://images.unsplash.com/photo-1757031298215-5041017293ae?auto=format&fit=crop&w=1200&q=80',
        alt: 'Cầu thủ hai đội bắt tay sau trận',
        label: 'Giao lưu',
        tone: 'secondary',
        title: 'Fair Play - Nụ cười sau trận',
        description: 'Bắt tay thật chặt tình bạn hữu sau trận đấu kịch tính, cùng uống nước và trò chuyện.',
      },
      {
        id: 'p4',
        image:
          'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=80',
        alt: 'Pha tranh chấp bóng quyết liệt dưới ánh đèn sân',
        label: 'Trận 1',
        tone: 'primary',
        title: 'Pha tranh chấp bóng quyết liệt và chuẩn xác',
        description: 'Pha bóng cống hiến đầy tốc độ dưới dàn đèn sân bóng cỏ nhân tạo.',
      },
    ],
  },
}