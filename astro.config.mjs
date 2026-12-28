import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [preact()],
  // corne-cli only lets this origin in by default.
  server: { host: '127.0.0.1', port: 4321 },
});
