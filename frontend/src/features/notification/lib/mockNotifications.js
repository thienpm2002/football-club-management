// Dữ liệu minh họa. Khi có API thì xóa file này và sửa services/notification.service.js.
import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

// type: 'event' | 'match' | 'comment' | 'system'
export const MOCK_NOTIFICATIONS = [
  {
    id: 'n1',
    type: 'event',
    title: 'Sự kiện mới: Giao lưu bóng đá phong trào cuối tuần',
    message: 'Chuỗi trận giao hữu đang diễn ra tại sân bóng CLB. Xem lịch thi đấu và kết quả.',
    link: ROUTES.EVENT_DETAIL(7),
    createdAt: minutesAgo(10),
    read: false,
  },
  {
    id: 'n2',
    type: 'match',
    title: 'Kết quả Trận 1: FC Thanh Xuân 3 - 2 FC Anh Em Văn Quán',
    message: 'Video toàn trận và highlight đã được đăng.',
    link: ROUTES.EVENT_DETAIL(7),
    createdAt: minutesAgo(120),
    read: false,
  },
  {
    id: 'n3',
    type: 'comment',
    title: 'Tuấn Anh đã bình luận về ảnh của bạn',
    message: 'Ảnh đẹp quá, cho mình xin bản gốc nhé.',
    link: ROUTES.MEDIA,
    createdAt: minutesAgo(300),
    read: false,
  },
  {
    id: 'n4',
    type: 'event',
    title: 'Nhắc lịch: Sinh hoạt kỹ thuật tối thứ 4',
    message: 'Buổi tập bắt đầu lúc 19:00, nhớ mang giày và nước uống.',
    link: ROUTES.EVENT_DETAIL(2),
    createdAt: minutesAgo(60 * 24 * 2),
    read: true,
  },
  {
    id: 'n5',
    type: 'system',
    title: `Chào mừng bạn đến với ${SITE.name}`,
    message: 'Tài khoản của bạn đã được kích hoạt. Chúc bạn có những buổi sinh hoạt vui vẻ!',
    link: ROUTES.ABOUT,
    createdAt: minutesAgo(60 * 24 * 3),
    read: true,
  },
]