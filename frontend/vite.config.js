import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    allowedHosts: ['blog-property-level.ngrok-free.dev'],
    proxy: {
      '/api': {
        target: 'http://localhost:8080', // đổi nếu backend chạy cổng khác
        changeOrigin: true,
        // Chỉ dùng khi dev qua ngrok: để backend thấy Origin quen thuộc
        // (đã nằm trong CORS) thay vì origin ngrok.
        headers: { Origin: 'http://localhost:5173' },
      },
    },
  },
})