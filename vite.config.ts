import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// "/" is the landing page (index.html); these paths belong to the app (studio.html).
const appPages: Plugin = {
  name: 'app-pages',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/(studio|events|g|archive|2026)(\/|\?|$)/.test(req.url ?? '')) req.url = '/studio.html';
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), appPages],
  build: { rollupOptions: { input: ['index.html', 'studio.html'] } },
  server: { host: true, proxy: { '/api': 'http://localhost:3000', '/media': 'http://localhost:3000' } },
});
