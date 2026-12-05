// Dữ liệu minh họa. Khi có API thì xóa file này và sửa services/media.service.js.
import { MOCK_EVENT_DETAILS } from '@/features/event/lib/mockEventDetails'

const SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
const [, PHOTO_HUDDLE, PHOTO_FAIRPLAY, PHOTO_DUEL] = MOCK_EVENT_DETAILS[7].gallery.map((photo) => photo.image)

const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString()
const daysAgo = (days) => hoursAgo(days * 24)

const COMMENT_POOL = [
  ['Nguyễn Văn Hùng', 'Trận này anh em đá quá nhiệt tình! Pha sút đẹp mắt và phối hợp tam giác rất nhuyễn.'],
  ['Trần Trọng Nam', 'Tinh thần fair-play tuyệt vời, hẹn tái đấu tuần sau nhé anh em!'],
  ['Lê Quang Vinh', 'Ảnh đẹp quá, cho mình xin bản gốc nhé.'],
  ['Phạm Đức Thành', 'Cảm ơn ban tổ chức đã sắp xếp chu đáo.'],
  ['Hoàng Minh Khôi', 'Khoảnh khắc này nhìn lại vẫn thấy nổi da gà.'],
  ['Vũ Thế Anh', 'Tuần sau mình đá tiếp nhé, nhớ mang giày đinh dẹt.'],
  ['Đặng Gia Huy', 'Quá đỉnh, lưu lại làm kỷ niệm!'],
  ['Bùi Anh Tuấn', 'Anh em đá hay quá, tiếc là hôm đó mình bận.'],
  ['Ngô Hải Long', 'Ai có thêm ảnh trận này đăng lên giúp mình với.'],
]

function makeComments(prefix, count) {
  return COMMENT_POOL.slice(0, count).map(([name, content], index) => ({
    id: `${prefix}-c${index + 1}`,
    author: { name },
    content,
    createdAt: hoursAgo(count - index + 1),
  }))
}

export const MOCK_MEDIA = [
  {
    id: 'm1',
    type: 'photo',
    title: 'Chiến thắng trong trận giao hữu cuối tuần',
    description:
      'Khoảnh khắc toàn đội gắn kết và thể hiện phong độ thăng hoa trong hiệp 2. Cảm ơn các anh em đã cống hiến hết mình!',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCXsavN9vaKg2ywdJQdUMTsDuLnQz3Xc4HN7s3EYxCCWRzMp-LSmT4z7XAvK_2wkqSLXyTSFpHGzn6OrXOT_XeNknRuGqa2sHLbkADcImAlhwkdcbp0wGEs2xly4IMld9CMDqP_KxGgcePC-dkcOkAPe-yO2qbBB7zpl2mDIeOJSmO33Kqw1e94Ggt-1BU9npFGmq7JOG16kGfv_z1-sSsrS499aDmYs3AN3J8wBWsH',
    eventId: 7,
    author: { name: 'Tuấn Anh (Đội phó)' },
    createdAt: hoursAgo(5),
    comments: makeComments('m1', 4),
  },
  {
    id: 'm2',
    type: 'video',
    title: 'Những pha bóng đáng nhớ – Trận 1',
    description: 'Tổng hợp các pha bóng đẹp nhất của Trận 1: từ bàn thắng mở tỉ số đến cú sút ấn định chiến thắng 3-2.',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA_BYaX99AFlRL1RCLK53z9leJjJhODPjlegAM1Mxdah7CvTWqIYyTfIfaQzbAMIcb0XJJZHLQUsOyhDR91y_RlFpnW0z7N-nIP8cs12McsqdIeVfVVLVoFodLxLXcCWVzhg0vW9oKWLS_Rhou-hCpxeHS1vHIM-6F_Bmn3fBVhtMyKZ5R9SlpIPfs65fw9H-F-3JSOPetkpprUcvSDCQ-uZj1LdMu1UZ405u5bMOEG',
    videoUrl: SAMPLE_VIDEO,
    duration: '03:45',
    eventId: 7,
    author: { name: 'Minh Hoàng' },
    createdAt: hoursAgo(9),
    comments: makeComments('m2', 3),
  },
  {
    id: 'm3',
    type: 'photo',
    title: 'Khoảnh khắc quyết tâm trước giờ bóng lăn',
    description: 'Toàn đội chụm tay trước giờ bóng lăn, nhắc nhau thi đấu hết mình và giữ tinh thần fair-play.',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCTYOrkuAjSgwEQvj7xoZ9ZkwOgCuseSyT1IkXCrVv9ujX_fqjqpEU-5uZf7mgsPKBTZF0HsHwOHkktgL3yimVP9Pkti6PIT9ppOSBGfAUIUXBzCrMwjW0pPo5889JMe7Tu_xjtuywHUj5BALp5SfXvZdnirbNvtDQkVZ7WPTqisyenfCo_mvP3Yr7yRdOT2fDgg401U9ZIqpsg8v11RPiey3NmtsTYSVgL9598w_UQ',
    eventId: 7,
    author: { name: 'Văn Đức' },
    createdAt: hoursAgo(12),
    comments: makeComments('m3', 7),
  },
  {
    id: 'm4',
    type: 'photo',
    title: 'Giao lưu cùng đối thủ – Nụ cười sau trận',
    description: 'Hai đội ngồi lại bên băng ghế, bắt tay và trò chuyện sau trận đấu kịch tính.',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAyM2rvWJZATWlqJObY4Ebt5cFlvqpoiQHHBnduLPiV8YHvHGvOpt6_owtoHY9EZU30-AX3rYpT_JbJY0jGrMvdztW5T9ZXH-84p1wtPpEIfK7de7auDBbsl1v_p875v-KxXzarJOE6P4CE4DFSiI92Fl37Ni7sEBkGvrBaWGuLVZKML8V1U1UdCLfEH-c-_Rt1oJmsTkTEAwyLozVgBbLO04CdxiMb4UMtdz77QMe5',
    eventId: 3,
    author: { name: 'Đức Hải' },
    createdAt: daysAgo(7),
    comments: makeComments('m4', 2),
  },
  {
    id: 'm5',
    type: 'video',
    title: 'Pha phản công ghi bàn ấn định tỉ số',
    description: 'Đường chuyền xuyên tuyến và cú dứt điểm lạnh lùng ở phút cuối.',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA7EtGlThwXUfEv9wA3R0Yv576NBZKqyRiryhv560Tl-8f_EQVbY2Idei0q3FssV1M__O0apBZA920oBwVdOh9PqUVfFnfyQMZ_hXKxvVJMf7W8SiDhndjBDmIVHd1kKYBhPD7dKf14hn--sIvpMakor9P20THZNH14Nke2nmysaJt56eu5714B0kpuxfnLRl7k3pgCsJzJn71Mk6oSLB6DSa4QePu6hv1iwfmZjVLq',
    videoUrl: SAMPLE_VIDEO,
    duration: '01:20',
    eventId: 4,
    author: { name: 'Quốc Bảo' },
    createdAt: daysAgo(14),
    comments: makeComments('m5', 2),
  },
  {
    id: 'm6',
    type: 'photo',
    title: 'Ảnh tập thể CLB tháng 11',
    description: 'Ảnh lưu niệm toàn thể anh em sau buổi họp mặt tổng kết quý.',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBPgRIVyD109g4IcGsNUeG0pFXJi6ETH63t5-3gIstko_d3dySOyhH9Si7YnlWdbd8JNt7uN9o-Dp4AxuzL-9ZixkP79FVqiDm4n6OTlTjls5DYQlVVj7QTKNMBnV2zax-poirjrUOhiTu99TFFrbF0AY25JfA3WSzNY4X7J3Zjklrv5ue5h3YCPMqJsANIoYYk0vtvzPOPCfz31hwZKqYhcXBifvTHL4oktRWzVp-Y',
    eventId: 5,
    author: { name: 'Ban cán sự', isStaff: true },
    createdAt: daysAgo(16),
    comments: makeComments('m6', 9),
  },
  {
    id: 'm7',
    type: 'photo',
    title: 'Vòng tròn quyết tâm trước buổi tập',
    description: 'Anh em chụm tay hô vang trước buổi sinh hoạt kỹ thuật.',
    image: PHOTO_HUDDLE,
    eventId: 2,
    author: { name: 'Thanh Tùng' },
    createdAt: daysAgo(20),
    comments: makeComments('m7', 1),
  },
  {
    id: 'm8',
    type: 'photo',
    title: 'Bắt tay fair play sau trận',
    description: 'Cái bắt tay thân tình giữa hai đội sau trận giao hữu.',
    image: PHOTO_FAIRPLAY,
    eventId: 6,
    author: { name: 'Hải Nam' },
    createdAt: daysAgo(24),
    comments: [],
  },
  {
    id: 'm9',
    type: 'photo',
    title: 'Pha tranh chấp bóng quyết liệt',
    description: 'Một pha tranh chấp tay đôi trong hiệp 1 dưới ánh đèn sân.',
    image: PHOTO_DUEL,
    eventId: 1,
    author: { name: 'Ngọc Sơn' },
    createdAt: daysAgo(26),
    comments: makeComments('m9', 3),
  },
]