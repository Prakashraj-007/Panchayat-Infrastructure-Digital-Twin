import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const proxy = { '/api': env.VITE_BACKEND_ORIGIN || 'http://127.0.0.1:8000' }
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'icon-192.png'],
        manifest: {
          name: 'Panchayat Infrastructure Digital Twin',
          short_name: 'Panchayat Twin',
          description: 'Prototype asset register for Kanniyakumari panchayats',
          theme_color: '#0a2a43',
          background_color: '#f1f5f8',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Only the app shell is cached. OpenStreetMap tiles must not be bulk-cached.
          globPatterns: ['**/*.{js,mjs,css,html,svg,woff2}'],
          navigateFallbackDenylist: [/^\/api/],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        },
      }),
    ],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: { chunkSizeWarningLimit: 1200 },
    server: { proxy },
    preview: { proxy },
  }
})
