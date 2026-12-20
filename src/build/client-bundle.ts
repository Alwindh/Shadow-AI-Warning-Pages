import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import type { SiteConfig } from '../config/schema';
import type { RuntimeConfig } from '../client/types';
import { ingestionEndpoint, instrumentationKey } from '../config/load';

export function runtimeConfig(cfg: SiteConfig): RuntimeConfig {
  return {
    locales: cfg.locales,
    defaultLocale: cfg.defaultLocale,
    vendor:
      cfg.vendor.name === 'zscaler'
        ? { name: 'zscaler', gateway: cfg.vendor.gateway }
        : { name: 'generic', continueHosts: cfg.vendor.continueHosts },
    requireAcknowledgement: cfg.requireAcknowledgement,
    logging: {
      provider: cfg.logging.provider,
      endpoint: cfg.logging.endpoint,
      instrumentationKey: cfg.logging.provider === 'appinsights' ? instrumentationKey(cfg.logging.connectionString) : '',
      sampleRate: cfg.logging.sampleRate,
      includeUser: cfg.logging.includeUser,
      includeFullUrl: cfg.logging.includeFullUrl,
    },
  };
}

let cached: Promise<{ code: string; hash: string }> | undefined;

/**
 * Bundles src/client/main.ts into one small classic script (IIFE, ES2017) with only the chosen
 * vendor adapter and logger. It is inlined in <head> so it runs before first paint.
 */
export function clientBundle(cfg: SiteConfig): Promise<{ code: string; hash: string }> {
  cached ??= (async () => {
    const result = await build({
      entryPoints: [resolve(process.cwd(), 'src/client/main.ts')],
      bundle: true,
      write: false,
      minify: true,
      format: 'iife',
      target: ['es2017', 'chrome64', 'edge79', 'firefox67', 'safari12'],
      legalComments: 'none',
      define: {
        __SAW_CONFIG__: JSON.stringify(runtimeConfig(cfg)),
        __SAW_VENDOR__: JSON.stringify(cfg.vendor.name),
        __SAW_LOGGER__: JSON.stringify(cfg.logging.provider),
        __SAW_INGEST__: JSON.stringify(cfg.logging.provider === 'appinsights' ? ingestionEndpoint(cfg.logging.connectionString) : ''),
      },
    });
    const code = result.outputFiles[0].text.trim();
    const hash = `sha256-${createHash('sha256').update(code).digest('base64')}`;
    return { code, hash };
  })();
  return cached;
}
