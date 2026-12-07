const wait = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms))

const SERVICES = [
  { id: 'api', name: 'Backend API (Spring Boot REST API)', description: 'Dịch vụ API xử lý logic nghiệp vụ và xác thực tài khoản.' },
  { id: 'database', name: 'Cơ sở dữ liệu (MySQL Database)', description: 'Lưu trữ dữ liệu hội viên, tài khoản, phân quyền và nhật ký.' },
  { id: 'media', name: 'Dịch vụ lưu trữ Media (Cloudinary)', description: 'Lưu trữ và tối ưu hóa hình ảnh đại diện và tư liệu câu lạc bộ.' },
  { id: 'email', name: 'Dịch vụ Email (SMTP / Mail Service)', description: 'Gửi email kích hoạt tài khoản và mã xác thực đặt lại mật khẩu.' },
]

const monitoringService = {
  // TODO: const res = await api.get('/admin/health'); return res.data
  // Hình dạng trả về: { checkedAt, services: [{ id, name, description, status: 'healthy'|'degraded'|'down', latencyMs }] }
  async check() {
    await wait()
    return {
      checkedAt: new Date().toISOString(),
      services: SERVICES.map((service) => ({
        ...service,
        status: 'healthy',
        latencyMs: 20 + Math.round(Math.random() * 90),
      })),
    }
  },
}

export default monitoringService