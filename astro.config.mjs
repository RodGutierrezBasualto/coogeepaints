// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Public pages are built ahead of time from content/*.json and published by GitHub Pages. Only the admin, its API and
// the photo fallback run as a Cloudflare Worker; admin saves commit to GitHub, which rebuilds the site.
// SITE_URL / BASE_PATH come from the GitHub Pages workflow: the preview lives at
// https://rodgutierrezbasualto.github.io/coogeepaints/ (base "/coogeepaints/"); on coogeepaints.com the base is "/".
export default defineConfig({
  site: process.env.SITE_URL || 'https://coogeepaints.com',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough', platformProxy: { enabled: false } }),
  security: { checkOrigin: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
