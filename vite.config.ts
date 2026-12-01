import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from https://chakir-m.github.io/cdo-academy/
// The bundle is split into several smaller files (libraries, course content, app) so that one large download
// cut short by the network or a cache cannot break the whole site.
export default defineConfig({
  base: '/cdo-academy/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/](firebase|@firebase)/.test(id)) return 'firebase';
          if (id.includes('node_modules')) return 'vendor';
          if (/src[\\/]data[\\/]content[\\/]p[1-4]/.test(id)) return 'content-a';
          if (/src[\\/]data[\\/]content[\\/]p[5-6]/.test(id)) return 'content-b';
          if (/src[\\/]data[\\/]content[\\/]p7/.test(id)) return 'content-c';
          if (/src[\\/]data[\\/]/.test(id)) return 'data';
        },
      },
    },
  },
});
