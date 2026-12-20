// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Plain static files: host anywhere (Azure Static Web Apps, IIS, nginx, a CDN, a blob container).
  output: 'static',
  // Pages are served as /, /data-upload/ etc. Override with SAW_BASE when hosting under a sub-path.
  base: process.env.SAW_BASE ?? '/',
  trailingSlash: 'ignore',
  build: {
    // Everything ends up inside the HTML: one request per page view, nothing else to fetch.
    inlineStylesheets: 'always',
    format: 'directory',
  },
  compressHTML: true,
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
  security: {
    // Emits a strict Content-Security-Policy <meta> with hashes for the inline style and script.
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self' data:",
        "base-uri 'none'",
        "form-action 'none'",
      ],
    },
  },
});
