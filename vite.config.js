import { defineConfig } from 'vite'
import { resolve } from 'path'
import { readFileSync, copyFileSync } from 'fs'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
  plugins: [
    {
      name: 'copy-service-worker',
      closeBundle() {
        try {
          copyFileSync('service-worker.js', 'dist/service-worker.js');
          console.log('Service Worker copied to dist folder');
        } catch (error) {
          console.error('Failed to copy service-worker.js:', error);
        }
      }
    }
  ]
}) 