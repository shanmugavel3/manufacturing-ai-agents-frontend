import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The backend address comes from VITE_API_BASE_URL (.env.development / .env.production), not from a dev proxy,
// so the production build calls the Azure backend directly.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  },
  build: {
    outDir: 'dist',          // Azure Static Web Apps "Output location"
    emptyOutDir: true,
    sourcemap: false
  }
});
