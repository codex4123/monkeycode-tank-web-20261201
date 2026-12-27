import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['.monkeycode-ai.online']
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: ['.monkeycode-ai.online']
  }
} as Parameters<typeof defineConfig>[0])
