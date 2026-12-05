import api from '@/api/axios'
import { uploadByTicket } from '@/features/user/lib/storageUpload'

const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

const userService = {
  async getCurrentUser() {
    return await api.get('/users/me')
  },

  async updateProfile(payload) {
    const {data : user} = await api.patch('/users/me', payload)
    return user;
  },

  async uploadAvatar(file) {
    if (!ALLOWED.includes(file.type)) throw new Error('Chỉ hỗ trợ JPG, PNG, WebP');
    if (file.size > MAX_SIZE) throw new Error('Ảnh tối đa 2MB');

    // 1. xin ticket
    const { data: ticket } = await api.post('/users/me/avatar/upload-ticket', {
      contentType: file.type,
      size: file.size,
    });

    // 2. upload thẳng lên kho lưu trữ
    await uploadByTicket(ticket, file);

    // 3. báo backend xác nhận; dùng key do SERVER cấp
    const { data } = await api.post('/users/me/avatar/complete', { key: ticket.key });
    return data.avatarUrl;
  },

  // TODO: await api.delete('/users/me/avatar')
  async removeAvatar() {
    await wait()
    return { avatarUrl: null }
  },

  async changePassword(payload) {
    return await api.patch('/users/me/password', payload)
  },
}

export default userService