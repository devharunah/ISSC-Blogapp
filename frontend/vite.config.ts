/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    rollupOptions: {
      output: {
        // Split rarely-changing libraries into their own cacheable files.
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          ui: ["radix-ui", "lucide-react", "sonner"],
          data: ["@tanstack/react-query", "axios", "react-hook-form", "zod"],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
  },
})
