import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['.monkeycode-ai.online', '.side419.cn', 'preview.mcode.side419.cn'],
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: ['.monkeycode-ai.online', '.side419.cn', 'preview.mcode.side419.cn'],
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
