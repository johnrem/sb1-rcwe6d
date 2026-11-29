import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Two pages: the dashboard/Content Studio app, and the fan-facing Pick'em ballot.
      input: { main: 'index.html', ballot: 'ballot.html' },
    },
  },
  server: {
    // `npm run dev:api` serves the Netlify functions locally.
    proxy: { '/api': 'http://localhost:8788' },
  },
});
