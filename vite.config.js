import { defineConfig } from 'vite';
import { CONFIG } from './src/config.js';

// Adresse, unter der das Spiel später liegt, mit / am Schluss. Nötig, damit WhatsApp, Instagram & Co. das Vorschaubild finden.
const ADRESSE = 'https://kennykindle.github.io/sareis-spiel/';

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  worker: { format: 'es' },
  plugins: [{ name: 'vorschaubild-adresse', transformIndexHtml: (h) => h.replaceAll('%OG_BASIS%', ADRESSE || './').replaceAll('%TICKET_URL%', CONFIG.TICKET_URL) }],
});
