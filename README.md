# Shadow AI warning pages

Fast, brandable pages that tell employees an AI tool is **not approved** (warning, orange) or **blocked** (red), and point them to the approved alternative (Microsoft 365 Copilot by default). Built for Zscaler, and easy to adapt to other gateways.

- **Fast and robust at scale.** Each page is one static HTML file of about 5 KB compressed, with the CSS and script inlined. One request per view, no frameworks or fonts at runtime, cacheable everywhere. Without JavaScript it still shows a correct block page.
- **Block and warn from one page.** The mode comes from the URL (`?mode=warn`, or Zscaler's `action=caution`), from a fixed path (`/warn/`, `/block/`) or from the page's default.
- **Clear and calm.** Each page explains why in a short list: data confidentiality, privacy and GDPR, intellectual property, and accuracy. In warn mode, users tick "I understand the risks" before continuing, with no timers.
- **Brandable.** Organisation name, logo, colours (light and dark), links and texts live in `site.config.ts` and `profiles/*.yaml`.
- **Different pages for different cases.** Each file in `profiles/` becomes its own page, such as `/` for unapproved AI tools and `/data-upload/` for uploads.
- **Accessible.** Built for WCAG 2.2 AA: the build checks colour contrast, and the tests run axe and check reflow at 320 px, 200% text size, keyboard use, dark mode and Windows high contrast. It respects the user's font size, uses no colour-only meaning and has large touch targets.
- **Optional logging.** Azure Application Insights, any HTTPS endpoint, or none. No personal data by default.
- **English.** More languages can be added later in `src/i18n/ui.ts` and the profiles.

## Screenshots

| Warning (orange, user may continue)        | Block (red, no way to continue)           |
| ------------------------------------------ | ----------------------------------------- |
| ![Warning page](docs/screenshots/warn.png) | ![Block page](docs/screenshots/block.png) |

## Quick start

Requires Node.js 22 or later.

```bash
npm ci
npm run dev        # http://localhost:4321/?mode=warn&url=https://chatgpt.com
npm run build      # static site in dist/
npm run check      # lint, typecheck, unit tests, build, browser tests
npm run format     # fix formatting and lint issues
```

Try these in the browser:

| URL                                               | Shows                                             |
| ------------------------------------------------- | ------------------------------------------------- |
| `/?url=https://chatgpt.com`                       | Block page                                        |
| `/?mode=warn&url=https://chatgpt.com&zsq=abczsq1` | Warning with "Continue anyway"                    |
| `/?mode=warn`                                     | Warning without continue (nothing to continue to) |
| `/data-upload/?url=https://grok.com`              | Upload profile (defaults to warn)                 |

## Configure

1. **`site.config.ts`**: organisation, logo, colours, approved alternative, "read more" link, "request a review" link (block pages), optional support link, gateway (`vendor`), logging. The build fails with a clear message if something is invalid or a colour pair is not readable.
2. **`profiles/*.yaml`**: the texts and reasons per kind of page and per mode. `default.yaml` is served at `/`, `/warn/` and `/block/`, and any other file at `/<file name>/` (plus `warn/` and `block/` under it). `{alternative}` and `{organisation}` are filled in automatically.
3. **Logo (optional)**: put a small SVG in `brand/` and set `brand.logo`. It is inlined, so keep it under about 2 KB. Without a logo the page has no header.

## URL parameters

| Parameter                                            | Meaning                                                           |
| ---------------------------------------------------- | ----------------------------------------------------------------- |
| `mode`                                               | `warn` or `block`. Overrides everything else, including the path. |
| `url`                                                | The site the user tried to open. Only its host name is shown.     |
| Zscaler: `cat`, `rule`, `action`, `zsq`, `user`, ... | See [docs/zscaler.md](docs/zscaler.md).                           |
| Generic: `category`, `rule`, `continue`              | See [docs/gateways.md](docs/gateways.md).                         |

Warn mode shows "Continue anyway" only when the gateway gives a safe way to continue. A warning that can't continue still shows the alternative and the policy link.

## Host it

`npm run build` writes plain files to `dist/`. Host them anywhere: Azure Static Web Apps, Azure Storage static website, IIS, nginx or a CDN. Example settings with caching and security headers are in [`deploy/`](deploy/). See [docs/hosting.md](docs/hosting.md).

## Maintenance

CI runs lint, typecheck, unit tests, the build and browser tests (Chromium, Firefox, WebKit) on every pull request. Dependabot opens weekly pull requests for dependency updates, with minor and patch updates grouped into one.

## More

- [docs/architecture.md](docs/architecture.md): why static, and how dynamic behaviour, logging and multiple page types fit in
- [docs/zscaler.md](docs/zscaler.md): Zscaler setup
- [docs/gateways.md](docs/gateways.md): other gateways, and adding an adapter
- [docs/logging.md](docs/logging.md): Application Insights and other logging, with example queries
- [docs/hosting.md](docs/hosting.md): hosting, caching and CSP

## License

[MIT](LICENSE). You may use, change and redistribute it, including inside your company, as long as the license notice is kept.
