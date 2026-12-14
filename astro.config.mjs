import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

// Tailwind v3 via PostCSS. This reproduces what the retired @astrojs/tailwind integration did:
// inject the base/components/utilities layers into every page (public site and admin alike).
const tailwindStyles = {
  name: 'tailwind-styles',
  hooks: {
    'astro:config:setup': ({ injectScript }) => {
      injectScript('page-ssr', "import '/src/styles/tailwind.css';");
    },
  },
};

export default defineConfig({
  site: 'https://eddigitalagency.it',
  output: 'server',
  // Keep whitespace between inline elements exactly as authored (Astro 7's compression removes the
  // space in e.g. `</a> <span>·</span> <a>`, which shifts the legal-page footer links).
  compressHTML: false,
  adapter: node({ mode: 'standalone' }),
  i18n: {
    defaultLocale: 'it',
    locales: ['it', 'en', 'de'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    tailwindStyles,
    react(),
    sitemap({
      i18n: {
        defaultLocale: 'it',
        locales: { it: 'it', en: 'en', de: 'de' },
      },
      filter: (page) => !page.includes('/admin/'),
      // Canonical URLs carry no trailing slash — keep the sitemap consistent
      serialize(item) {
        const strip = (u) => (u.replace(/\/+$/, '') === 'https://eddigitalagency.it' ? u : u.replace(/\/+$/, ''));
        item.url = strip(item.url);
        if (item.links) item.links = item.links.map((l) => ({ ...l, url: strip(l.url) }));
        item.lastmod = new Date().toISOString(); // data dell'ultimo deploy
        return item;
      },
    }),
  ],
  security: {
    checkOrigin: false,
  },
  server: {
    allowedHosts: true,
  },
  vite: {
    server: {
      allowedHosts: true,
    },
  },
});
