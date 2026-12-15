import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Keep the frontend in a single bundle for this project.
    chunkSizeWarningLimit: 700,
  },
});
