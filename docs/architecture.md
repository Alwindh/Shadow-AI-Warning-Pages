# Architecture

## Why static HTML

The page is shown tens of thousands of times a day, at the moment someone is interrupted. It has to appear instantly, work on every device and never be down. Static files do that best: nothing to run or patch on a server, they cache on every layer, and they scale on a CDN or a storage account.

Each page is **one HTML file** of about 5 KB gzip, with the CSS and a 4 KB script inlined. The build fails if a page goes over 14 KB gzip, so the page always fits in the first network round trip.

## Where the dynamic parts go

| Need                                             | How it works while staying static                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Block or warn depending on how the user got here | Mode priority: `?mode=`, then the `/warn/` or `/block/` path, then the gateway's own signal (Zscaler `action`), then the profile default. The fixed paths also work without JavaScript. A small script in `<head>` reads the URL **before the first paint** and sets `data-mode` on `<html>`. CSS shows the right texts and colours, so there is no flash. |
| Continue past a Zscaler caution                  | The browser goes to the Zscaler gateway's `/_sm_ctn` URL with the request id from `zsq`. Zscaler does the rest, so no server is needed here.                                                                                                                                                                                                               |
| Logging                                          | The browser sends one small request per event straight to Application Insights (or another endpoint) with `sendBeacon`. It never delays the page, and a logging outage can't break it.                                                                                                                                                                     |
| Different warnings for different cases           | One YAML file per profile in `profiles/`, each built to its own URL. Point different gateway rules at different URLs.                                                                                                                                                                                                                                      |
| Different branding per organisation              | `site.config.ts` and `brand/`. Build once per organisation, for example in a CI matrix.                                                                                                                                                                                                                                                                    |
| Languages                                        | English only for now. If languages are added, all of them go in the HTML, the script picks one from `?lang=` or the browser, and CSS hides the others.                                                                                                                                                                                                     |

If a later need truly requires a server (for example, signed continue tokens), the same Astro project can add a server endpoint without changing the pages.

## Failure behaviour

- **No JavaScript, or the script fails:** the page shows the default language's block page, with the alternative and policy links. It fails closed.
- **Missing or odd parameters:** values are parsed defensively, capped at 200 characters and always inserted as text, never HTML. Only `http(s)` URLs are accepted.
- **Open redirects:** "continue" only goes to the configured Zscaler gateway, or for generic gateways to hosts in `continueHosts`.
- **Content Security Policy:** `default-src 'none'`. Only the page's own inline style and script are allowed, by hash, plus the logging endpoint for `connect-src`.

## Stack

- [Astro](https://astro.build) for static output, validated content (zod schemas) and CSP hashes.
- [esbuild](https://esbuild.github.io) bundles `src/client/` into one ES2017 script with only the chosen gateway adapter and logger. It supports Chrome and Edge 79+, Firefox 67+ and Safari 12+.
- TypeScript everywhere. Vitest for unit tests, Playwright and axe-core for browser and accessibility tests in Chromium, Firefox and WebKit, on desktop and mobile.

## Layout

```
site.config.ts         branding, links, gateway, logging
profiles/*.yaml        texts per page type
brand/                 optional logo
src/client/            runs in the browser: adapters/, loggers/, main.ts
src/components/        the page template
src/config/            config schema, validation, contrast check
src/build/             bundles the script and styles at build time
scripts/postbuild.mjs  CSP placement, size budget
deploy/                example hosting configs
tests/unit, tests/e2e
```
