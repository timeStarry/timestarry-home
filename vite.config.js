import { defineConfig } from 'vite';
import { siteConfig } from './src/config/site.config.js';

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function siteMetaPlugin() {
  return {
    name: 'site-config-html-inject',
    transformIndexHtml(html) {
      return html
        .replaceAll('__SITE_LANG__', escapeHtml(siteConfig.meta.lang))
        .replaceAll('__SITE_TITLE__', escapeHtml(siteConfig.meta.title))
        .replaceAll('__SITE_DESCRIPTION__', escapeHtml(siteConfig.meta.description))
        .replaceAll('__SITE_THEME_COLOR__', escapeHtml(siteConfig.meta.themeColor))
        .replaceAll('__BRAND_TITLE__', escapeHtml(siteConfig.brand.title))
        .replaceAll('__BRAND_MOTTO__', escapeHtml(siteConfig.brand.motto));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [siteMetaPlugin()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
