import { createHash } from 'node:crypto';
import { transform } from 'esbuild';
import type { Palette, SiteConfig } from '../config/schema';
import pageCss from '../styles/page.css?raw';

function vars(p: Palette, line: string): string {
  return [
    `--bg:${p.background}`,
    `--surface:${p.surface}`,
    `--text:${p.text}`,
    `--muted:${p.mutedText}`,
    `--primary:${p.primary}`,
    `--primary-text:${p.primaryText}`,
    `--link:${p.primary}`,
    `--warn:${p.warn}`,
    `--block:${p.block}`,
    `--line:${line}`,
  ].join(';');
}

/** Builds the one inline stylesheet: brand colours (light and dark) + page.css + locale switches. */
export async function pageStyles(cfg: SiteConfig): Promise<{ css: string; hash: string }> {
  const { light, dark } = cfg.brand;
  const localeRules = [
    `html:not([data-locale]) section[data-locale]:not([data-locale="${cfg.defaultLocale}"]){display:none}`,
    ...cfg.locales.map((l) => `html[data-locale="${l}"] section[data-locale]:not([data-locale="${l}"]){display:none}`),
  ].join('\n');
  const source = [
    `:root{color-scheme:light dark;${vars(light, '#D1D5DB')}}`,
    `@media (prefers-color-scheme:dark){:root{${vars(dark, '#30363D')}}}`,
    pageCss,
    localeRules,
  ].join('\n');
  const { code } = await transform(source, {
    loader: 'css',
    minify: true,
    target: ['chrome64', 'edge79', 'firefox67', 'safari12'],
  });
  const css = code.trim();
  return { css, hash: `sha256-${createHash('sha256').update(css).digest('base64')}` };
}
