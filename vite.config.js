import { defineConfig, loadEnv } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// Dev only: if DURUM_DOSYASI points at a local status file (e.g. in .env.local), serve it at
// /durum.js (plus sibling mola.js if present) so the scene runs on live data while developing.
function durumServisi(dosya) {
  return {
    name: 'durum-servisi',
    configureServer(server) {
      if (!dosya) return;
      const dizin = path.dirname(dosya);
      server.middlewares.use((req, res, next) => {
        const ad = (req.url || '').split('?')[0];
        const hedef = ad === '/durum.js' ? dosya : ad === '/mola.js' ? path.join(dizin, 'mola.js') : null;
        if (!hedef) return next();
        fs.readFile(hedef, (err, buf) => {
          if (err) { res.statusCode = 404; return res.end(); }
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(buf);
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const dosya = env.DURUM_DOSYASI ? path.resolve(env.DURUM_DOSYASI) : '';
  return {
    base: './',
    plugins: [durumServisi(dosya)],
    define: {
      __DEV_DURUM__: JSON.stringify(mode === 'development' && dosya ? '/durum.js' : ''),
    },
    build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
    server: { port: 5183, strictPort: true },
  };
});
