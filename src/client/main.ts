/**
 * Runs synchronously in <head>, before the first paint, so the right mode, colours and language
 * show straight away (no flash). The page is fully rendered in HTML; this script only chooses
 * what to show and fills in a few values. If anything here fails, the page stays a block page.
 *
 * Build-time constants (see src/build/client-bundle.ts):
 *   __SAW_CONFIG__  RuntimeConfig, __SAW_VENDOR__ and __SAW_LOGGER__  provider names (unused code is dropped).
 */
import { createGenericAdapter } from './adapters/generic';
import { createZscalerAdapter } from './adapters/zscaler';
import { pickLocale } from './lang';
import { pickMode } from './mode';
import { createAppInsightsLogger } from './loggers/appinsights';
import { createHttpLogger } from './loggers/http';
import type { GatewayAdapter, GatewayContext, Logger, Mode, RuntimeConfig, TelemetryEvent } from './types';
import { displayHost, parseHttpUrl } from './url';

declare const __SAW_CONFIG__: RuntimeConfig;
declare const __SAW_VENDOR__: 'zscaler' | 'generic';
declare const __SAW_LOGGER__: 'none' | 'appinsights' | 'http';
declare const __SAW_INGEST__: string;

const cfg = __SAW_CONFIG__;

function adapter(): GatewayAdapter {
  if (__SAW_VENDOR__ === 'zscaler') return createZscalerAdapter((cfg.vendor as { gateway: string }).gateway);
  return createGenericAdapter((cfg.vendor as { continueHosts: string[] }).continueHosts);
}

function logger(): Logger | undefined {
  const l = cfg.logging;
  if (Math.random() >= l.sampleRate) return undefined;
  if (__SAW_LOGGER__ === 'appinsights') return createAppInsightsLogger(__SAW_INGEST__, l.instrumentationKey);
  if (__SAW_LOGGER__ === 'http') return createHttpLogger(l.endpoint);
  return undefined;
}

/** Day-month-year, 24-hour, with time zone, e.g. "20 Dec 2026, 14:10:11 CET". */
function formatTime(date: Date): string {
  try {
    return date.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short',
    });
  } catch {
    return date.toISOString();
  }
}

function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  return new Promise((resolve, reject) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.className = 'visually-hidden';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    if (ok) resolve();
    else reject(new Error('copy failed'));
  });
}

function wireCopy(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((button) => {
    const details = button.closest('details');
    const status = details?.querySelector<HTMLElement>('[data-copy-status]');
    button.addEventListener('click', () => {
      const lines: string[] = [];
      details?.querySelectorAll('dt').forEach((dt) => {
        const dd = dt.nextElementSibling as HTMLElement | null;
        if (dt.hidden || !dd || dd.hidden || getComputedStyle(dt).display === 'none') return;
        const tidy = (el: Element) => (el.textContent || '').replace(/\s+/g, ' ').trim();
        lines.push(`${tidy(dt)}: ${tidy(dd)}`);
      });
      const say = (attr: string) => {
        if (status) status.textContent = button.getAttribute(attr) || '';
      };
      copyText(lines.join('\n')).then(
        () => say('data-copied'),
        () => say('data-copy-failed'),
      );
    });
  });
}

/** "Continue anyway": show "Continuing to …" and ignore extra clicks while the browser navigates. */
function wireContinue(root: ParentNode, host: string): void {
  root.querySelectorAll<HTMLAnchorElement>('a[data-continue]').forEach((link) => {
    const original = link.textContent || '';
    link.addEventListener('click', (e) => {
      if (link.getAttribute('aria-disabled') === 'true') return; // handled by the acknowledgement
      if (link.hasAttribute('data-busy')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      link.setAttribute('data-busy', '');
      const label = host ? link.getAttribute('data-busy-label-site') : link.getAttribute('data-busy-label');
      if (label) link.textContent = label.replace('{site}', host);
    });
    // Coming back with the Back button can restore this page from cache: reset the button.
    window.addEventListener('pageshow', () => {
      link.removeAttribute('data-busy');
      link.textContent = original;
    });
  });
}

function eventProperties(ctx: GatewayContext, mode: Mode, locale: string, profile: string): Record<string, string> {
  const props: Record<string, string> = { mode, locale, profile, vendor: __SAW_VENDOR__ };
  const target = parseHttpUrl(ctx.targetUrl);
  if (target) {
    props.host = target.hostname;
    if (cfg.logging.includeFullUrl) props.url = target.href;
  }
  if (ctx.category) props.category = ctx.category;
  if (ctx.rule) props.rule = ctx.rule;
  if (cfg.logging.includeUser && ctx.user) props.user = ctx.user;
  props.canContinue = String(!!ctx.continueUrl);
  return props;
}

function fill(
  root: ParentNode,
  ctx: GatewayContext,
  mode: Mode,
  locale: string,
  log: Logger | undefined,
  props: Record<string, string>,
): void {
  const host = displayHost(ctx.targetUrl);
  const html = document.documentElement;
  if (host) html.setAttribute('data-has-site', '');
  if (ctx.continueUrl) html.setAttribute('data-can-continue', '');

  root.querySelectorAll<HTMLElement>('[data-slot="site"]').forEach((el) => (el.textContent = host));
  root.querySelectorAll<HTMLElement>('[data-slot="category"]').forEach((el) => (el.textContent = ctx.category || ''));
  root.querySelectorAll<HTMLElement>('[data-slot="rule"]').forEach((el) => (el.textContent = ctx.rule || ''));
  const time = formatTime(new Date());
  root.querySelectorAll<HTMLElement>('[data-slot="time"]').forEach((el) => (el.textContent = time));
  root.querySelectorAll<HTMLElement>('[data-slot="page"]').forEach((el) => (el.textContent = `${props.profile} (${mode})`));
  root.querySelectorAll<HTMLElement>('[data-if="category"]').forEach((el) => (el.hidden = !ctx.category));
  root.querySelectorAll<HTMLElement>('[data-if="rule"]').forEach((el) => (el.hidden = !ctx.rule));

  const block = root.querySelector<HTMLElement>(`section[data-locale="${locale}"]`);
  const title = block && block.getAttribute(`data-title-${mode}`);
  if (title) document.title = title;

  root.querySelectorAll<HTMLAnchorElement>('a[data-continue]').forEach((a) => {
    if (ctx.continueUrl) a.href = ctx.continueUrl;
  });

  wireCopy(root);

  if (cfg.requireAcknowledgement) {
    root.querySelectorAll<HTMLInputElement>('input[data-ack]').forEach((box) => {
      const link = box.closest('section[data-locale]')?.querySelector<HTMLAnchorElement>('a[data-continue]');
      if (!link) return;
      const sync = () => link.setAttribute('aria-disabled', String(!box.checked));
      sync();
      box.addEventListener('change', sync);
      link.addEventListener('click', (e) => {
        if (!box.checked) {
          e.stopImmediatePropagation();
          e.preventDefault();
          box.focus();
        }
      });
    });
  }

  wireContinue(root, host);

  if (log) {
    const track = (name: TelemetryEvent['name']) => log.track({ name, properties: props });
    track('view');
    root.addEventListener('click', (e) => {
      const el = (e.target as Element | null)?.closest?.('[data-track]');
      if (!el || el.getAttribute('aria-disabled') === 'true') return;
      track(el.getAttribute('data-track') as TelemetryEvent['name']);
    });
  }
}

function start(): void {
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const ctx = adapter().parse(params);
  const mode = pickMode(params.get('mode'), html.getAttribute('data-path-mode'), ctx.mode, html.getAttribute('data-default-mode'));
  html.setAttribute('data-js', '');
  const locale = pickLocale(params.get('lang'), navigator.languages || [navigator.language], cfg.locales, cfg.defaultLocale);
  // Without a way to continue, a warning would be a dead end with a misleading button: the button is hidden by CSS.
  html.setAttribute('data-mode', mode);
  html.setAttribute('data-locale', locale);
  html.lang = locale;

  const props = eventProperties(ctx, mode, locale, html.getAttribute('data-profile') || 'default');
  let log: Logger | undefined;
  try {
    log = logger();
  } catch {
    log = undefined;
  }
  const run = () => fill(document, ctx, mode, locale, log, props);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
}

try {
  start();
} catch {
  /* Keep the server-rendered block page. */
}
