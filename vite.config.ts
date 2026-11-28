import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
import { orderEmail } from './src/email/orderEmail.ts'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [vue(), tailwindcss(), orderEmail(loadEnv(mode, process.cwd(), ['MAIL', 'VITE_DATABASE_URL']))],
}))
