import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['.monkeycode-ai.online', 'preview.mcode.side419.cn'],
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: ['.monkeycode-ai.online', 'preview.mcode.side419.cn'],
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
} as Parameters<typeof defineConfig>[0] & { test: { include: string[]; environment: string } });
