# Hosting

`npm run build` creates `dist/` with one `index.html` per profile. Serve it as static files.

| Host                                    | Config                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------- |
| Azure Static Web Apps                   | Copy `deploy/azure-static-web-apps/staticwebapp.config.json` into `dist/`. |
| IIS                                     | Copy `deploy/iis/web.config` into `dist/`.                                 |
| nginx                                   | See `deploy/nginx/nginx.conf`.                                             |
| Azure Storage static website, S3, a CDN | Upload `dist/` and set `Cache-Control` as below.                           |

## Caching

- `Cache-Control: public, max-age=600, stale-while-revalidate=86400`. Users get a cached copy instantly, and a config change goes live within 10 minutes.
- The page reads its parameters in the browser. If a CDN is in front, **cache without the query string**. Otherwise every blocked URL becomes its own cache entry.
- Turn on gzip or Brotli compression.

## Security headers

The page carries its own Content-Security-Policy in a `<meta>` tag, with hashes for its inline style and script. `dist/csp.txt` holds the same policy if you would rather send it as a header. Also send `Content-Security-Policy: frame-ancestors 'none'`, which can't go in a `<meta>`, plus `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`. The examples in `deploy/` do this.

## Several organisations

Build once per organisation with its own `site.config.ts`, `profiles/` and `brand/`, for example from a fork or a CI matrix that copies those in before `npm run build`. Use `SAW_BASE=/your-company/` to host under a sub-path.
