import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      components: path.resolve(__dirname, 'src/components/ui'),
      pages: path.resolve(__dirname, 'src/components/ui/pages'),
      hooks: path.resolve(__dirname, 'src/components/ui/hooks'),
      services: path.resolve(__dirname, 'src/components/ui/pages/live-recording-dashboard/services'),
      styles: path.resolve(__dirname, 'src/components/ui/pages/live-recording-dashboard/services/styles'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
