// Dữ liệu minh họa. Khi có API thì xóa file này và sửa services/event.service.js.
// Ngày được tính theo hôm nay để "sắp diễn ra" luôn nằm ở tương lai, "đã diễn ra" luôn ở quá khứ.

// weekday: 0 = Chủ nhật ... 6 = Thứ bảy. direction: 1 = tương lai, -1 = quá khứ.
function nearestWeekday(weekday, time, direction, extraWeeks = 0) {
  const [hours, minutes] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)

  do {
    date.setDate(date.getDate() + direction)
  } while (date.getDay() !== weekday)

  date.setDate(date.getDate() + 7 * extraWeeks * direction)
  return date.toISOString()
}

// Hôm nay lúc `time` (vd '08:00').
export function todayAt(time) {
  const [hours, minutes] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date.toISOString()
}

const LOCATION = 'Sân bóng cỏ nhân tạo (Khu vực tham khảo - Hà Nội)'

export const MOCK_EVENTS = [
  {
    id: 1,
    category: 'match',
    status: 'upcoming',
    title: 'Trận giao hữu phong trào: FC Phú Mỹ vs FC Cựu Sinh Viên Bách Khoa',
    description:
      'Trận bóng đá giao hữu sân 7 định kỳ cuối tuần, rèn luyện thể lực và kết nối anh em cựu sinh viên yêu thích thể thao phong trào.',
    startAt: nearestWeekday(6, '19:30', 1),
    location: LOCATION,
    tag: 'Sân 7',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCU3KnPTuO8unSi0BxC47TLhClENyqT18iloTXwEBSHmloXkHT6xwVsCSpNpz19Xhj6KpeVgh6QblBHKlKbtEkyLyFqOfaOQr1G2tFvGVkTbr33IJPzjNKDe46Ekp1cYe8jgW7h1v8VUYbvGOObF_3656pbj7qhRryCRaLD_LmrzV-66sVp7wVkc6Gayy3cpr8rJDQ3jm7QrrEazGk-MlhF3kz6ZaQVC2Fw2G0lBnig',
    imageAlt: 'Cầu thủ rê bóng trong trận giao hữu buổi tối dưới ánh đèn sân cỏ nhân tạo',
  },
  {
    id: 2,
    category: 'event',
    status: 'upcoming',
    title: 'Sinh hoạt kỹ thuật & Đấu tập chia đôi đội hình Thứ 4',
    description:
      'Buổi tập nội bộ tập trung khởi động cơ bản, hoàn thiện thể lực, phối hợp nhóm nhỏ và chia 2 đội hình đá tập giao lưu nhẹ nhàng.',
    startAt: nearestWeekday(3, '19:00', 1),
    location: LOCATION,
    tag: 'Tập luyện',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDjHRwQ-cKtB61by9f_SbB4Y64-fwWo3T9OY0GmlT8wxYltUyylooXQX1suvPvHZjCfnzeXGEDZKK24JDwbNUIFK-g9lJwtZkCku-Ha0rz8aC9EeynyyZqWXMAWEVIMgnxYLVcjM1fhNG5NLakEn7Y2BBbc56gtXU6Fqw1lUSQBNwgcqZXTJte4HVa7ZDkaLdqQherCrrfBcUNwBytRXiTiU_HqMtGzrIw2mdPPDdgv',
    imageAlt: 'Đội bóng chụm tay hô vang trước buổi tập',
  },
  {
    id: 3,
    category: 'match',
    status: 'upcoming',
    title: 'Trận giao hữu hữu nghị gặp CLB Anh Em Văn Quán',
    description:
      'Trận cầu truyền thống giao lưu mở rộng, thi đấu trên tinh thần tôn trọng đối thủ, giao lưu văn minh và gắn kết tình bằng hữu.',
    startAt: nearestWeekday(0, '16:30', 1),
    location: LOCATION,
    tag: 'Sân 7',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBRAI49ifiOy4X_HfqNDruco_86WSEn3tOXUWQsTNvRK-sco6qzBCRpPieYvy4XrdaB2yrTTFGZn0Mlhp-Wv4zeBc4OvR51XIP2c4vYwOqXjYSJVZeCB0-dNTHGTzOIpiw5t7PJPQAYVzTB_DIF_siprk1xTQsT7EoAL3wm8qnWFPxpvnC28jNxQgdDwQB8kK97lqg5shn9NV6IR82WKZr0aIz6Z-_7muc2YwCbsDnf',
    imageAlt: 'Cầu thủ hai đội bắt tay cười tươi bên băng ghế sau trận giao hữu',
  },
  {
    id: 4,
    category: 'match',
    status: 'completed',
    title: 'Giao lưu rèn luyện thể lực sân 7: FC Phú Mỹ vs FC Bách Khoa Trẻ',
    description:
      'Trận đấu diễn ra sôi nổi, tốc độ cao với 5 bàn thắng đẹp mắt. Hai đội duy trì tinh thần thi đấu lành mạnh và hữu nghị trọn vẹn.',
    startAt: nearestWeekday(6, '19:30', -1),
    location: LOCATION,
    tag: 'Sân 7',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAsxDcudC9Nmid4JVYImvs3ppqoG7IQZhlw-UbVdY71aEif3DkQD70BWW_0thFZAQ-bMju01X7MKmOKeUyLBwT2LCRCULwKBKzkK2QN2KLKXysiYcSil_Gjyt4bkc4G_NsfTbS7L7C2WtxSLtmPAqJVFNa2c9FcU6yWP0aFMlXVweF1cfJnYiII7DJc6JKqsDUtqHcx9kepe--PLv8eWycRhc5wWpXAmgNlF089FGZ0',
    imageAlt: 'Đội áo sọc xanh trắng đập tay ăn mừng sau trận đấu',
  },
  {
    id: 5,
    category: 'event',
    status: 'completed',
    title: 'Họp mặt tổng kết quý & Giao lưu trà đá sau trận đấu',
    description:
      'Buổi ngồi lại chia sẻ cảm xúc, đóng góp ý kiến về lịch sinh hoạt hàng tuần và duy trì sự gắn bó thân tình giữa các thành viên.',
    startAt: nearestWeekday(3, '20:30', -1, 1),
    location: LOCATION,
    tag: 'Gặp mặt',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBuvgvLC7R76XzKaZm3c-pB1EF1-WLA5TnghTCZSZ-5sxX0fnp5q1xKa5axq-sWD7NDbqGcMeLhRJmKVHWXd0AGAAuk2Csxr_cb5F2uBTrM2O7LNzF4WjeVUHBkFR5pwKbGF9ihsk7_oZ6cphb_mZLwf87lRkTiIEiAwFWOErC9aR_xecCjYZ5fumcV8OTj5TsRv6l8obOgD8iE1qkODvuPL6fNZ5-wuPZ6qeIIiXkl',
    imageAlt: 'Các thành viên ngồi cạnh sân uống trà đá và trò chuyện sau trận',
  },
  {
    id: 6,
    category: 'match',
    status: 'completed',
    title: 'Giao hữu nội bộ giao mùa cùng các cựu thành viên',
    description:
      'Trận bóng tái ngộ các anh em cựu thành viên từng sinh hoạt cùng CLB, diễn ra ấm cúng và đầy ắp nụ cười rạng rỡ.',
    startAt: nearestWeekday(0, '17:00', -1, 2),
    location: LOCATION,
    tag: 'Sân 7',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBlUhgrsAEgM3HrctcdNW_PwfkUWCnS4m6PNdx2fUv3U8LDoaC5yJtGajXIj9KgEK2e6PxOTXQEvPaDQYShae1eYSyrDfQZfmpZaUR61j1pQVW0N64mWVF0Vf2IzT13c1AtxGW50Ti2rBulHs6uoCPTuR0ddOgH90tFgVU_Z7ID8VZEEA3g9GVjg_7Q6fiEFu4FaKOZE0GPLx0fdDU8WCVQXEhg17cn8Ku3iIcTX7HL',
    imageAlt: 'Tiền đạo áo xanh khống chế bóng trên sân ướt, hậu vệ trượt cản phá',
  },
  {
    id: 7,
    category: 'event',
    status: 'ongoing',
    title: 'Giao lưu bóng đá phong trào cuối tuần',
    summary:
      'Chuỗi trận đấu giao hữu thể thao phong trào nhằm tăng cường tinh thần gắn kết, rèn luyện thể lực giữa các đội bóng anh em và cựu sinh viên trên địa bàn.',
    description:
      'Nhằm tạo dựng một sân chơi phong trào lành mạnh, rèn luyện thể chất sau những giờ làm việc căng thẳng, CLB tổ chức buổi giao lưu thường niên cuối tuần cùng các đội bóng khách mời thân hữu. Sự kiện là dịp gặp gỡ, chia sẻ kinh nghiệm và duy trì lối sống năng động tích cực cho toàn thể anh em.',
    startAt: todayAt('08:00'),
    location: 'Sân bóng CLB (Sân cỏ nhân tạo – Hà Nội)',
    tag: 'Giao lưu',
    image:
      'https://images.unsplash.com/photo-1757031298215-5041017293ae?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Các đội bóng giao lưu trên sân cỏ nhân tạo dưới ánh đèn buổi tối',
  },
]