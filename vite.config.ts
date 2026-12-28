import { defineConfig } from 'vite';

declare const process: { env?: Record<string, string | undefined> } | undefined;

const marker =
  (typeof process !== 'undefined' && process.env?.VITE_WORKFLOW_MARKER) ||
  'wf-4837a3ad-81c6-4c04-954d-978fb2960457';

export default defineConfig({
  define: {
    __WORKFLOW_MARKER__: JSON.stringify(marker),
  },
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
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
