import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from https://chakir-m.github.io/cdo-academy/
export default defineConfig({
  base: '/cdo-academy/',
  plugins: [react()],
});
