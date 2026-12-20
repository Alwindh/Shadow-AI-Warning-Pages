import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import rawConfig from '../../site.config';
import { paletteProblems } from './contrast';
import { siteConfigSchema, type SiteConfig } from './schema';

function load(): SiteConfig {
  const parsed = siteConfigSchema.safeParse(rawConfig);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`);
    throw new Error(`site.config.ts is invalid:\n${lines.join('\n')}`);
  }
  const cfg = parsed.data;
  const problems = [...paletteProblems('light', cfg.brand.light), ...paletteProblems('dark', cfg.brand.dark)];
  if (!cfg.locales.includes(cfg.defaultLocale)) problems.push('defaultLocale must be one of locales');
  if (problems.length) throw new Error(`site.config.ts is invalid:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  return cfg;
}

export const siteConfig = load();

/** The logo SVG, inlined so the page needs no extra request. */
export function logoSvg(): string {
  if (!siteConfig.brand.logo) return '';
  const svg = readFileSync(resolve(process.cwd(), siteConfig.brand.logo), 'utf8');
  return svg
    .replace(/<\?xml[^>]*>/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
}

/** Origin of the logging endpoint, for the CSP connect-src directive. */
export function loggingOrigin(cfg: SiteConfig = siteConfig): string {
  const l = cfg.logging;
  if (l.provider === 'http') return new URL(l.endpoint).origin;
  if (l.provider === 'appinsights') return new URL(ingestionEndpoint(l.connectionString)).origin;
  return '';
}

export function ingestionEndpoint(connectionString: string): string {
  const parts = Object.fromEntries(
    connectionString
      .split(';')
      .filter(Boolean)
      .map((kv) => {
        const i = kv.indexOf('=');
        return [kv.slice(0, i).trim().toLowerCase(), kv.slice(i + 1).trim()];
      }),
  );
  const endpoint = parts['ingestionendpoint'] || 'https://dc.services.visualstudio.com/';
  return endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
}

export function instrumentationKey(connectionString: string): string {
  const m = /InstrumentationKey=([^;]+)/i.exec(connectionString);
  return m ? m[1].trim() : '';
}
