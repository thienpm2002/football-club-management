import { create } from 'zustand'

let nextId = 1

// Hàng đợi toast toàn cục. Gọi: toast.success('Tiêu đề', 'Nội dung') ở bất kỳ đâu (không cần hook).
const useToastStore = create((set) => ({
  toasts: [],

  show: ({ title, message, tone = 'success', duration = 4500 }) => {
    const id = nextId++
    set((state) => ({ toasts: [...state.toasts, { id, title, message, tone, duration }] }))
    return id
  },

  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}))

export const toast = {
  success: (title, message) => useToastStore.getState().show({ title, message, tone: 'success' }),
  error: (title, message) => useToastStore.getState().show({ title, message, tone: 'error', duration: 6000 }),
}

export default useToastStore