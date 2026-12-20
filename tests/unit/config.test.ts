import { describe, expect, it } from 'vitest';
import { contrast, paletteProblems } from '../../src/config/contrast';
import { siteConfigSchema } from '../../src/config/schema';
import { ingestionEndpoint, instrumentationKey } from '../../src/config/load';
import config from '../../site.config';

describe('contrast', () => {
  it('matches known WCAG values', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });
  it('flags unreadable palettes', () => {
    const p = {
      background: '#FFFFFF',
      surface: '#FFFFFF',
      text: '#111111',
      mutedText: '#555555',
      primary: '#0F5FA6',
      primaryText: '#FFFFFF',
      warn: '#FFA500',
      block: '#B91C1C',
    };
    expect(paletteProblems('light', p).join()).toMatch(/warn on surface/);
  });
});

describe('site.config.ts', () => {
  it('is valid and readable in both colour schemes', () => {
    const cfg = siteConfigSchema.parse(config);
    expect([...paletteProblems('light', cfg.brand.light), ...paletteProblems('dark', cfg.brand.dark)]).toEqual([]);
  });

  it('requires a connection string for Application Insights', () => {
    const bad = { ...config, logging: { provider: 'appinsights' } };
    expect(siteConfigSchema.safeParse(bad).success).toBe(false);
  });
});

describe('connection string', () => {
  const cs =
    'InstrumentationKey=1111-2222;IngestionEndpoint=https://westeurope-5.in.applicationinsights.azure.com/;LiveEndpoint=https://x/';
  it('reads key and endpoint', () => {
    expect(instrumentationKey(cs)).toBe('1111-2222');
    expect(ingestionEndpoint(cs)).toBe('https://westeurope-5.in.applicationinsights.azure.com/');
  });
  it('defaults the endpoint', () => expect(ingestionEndpoint('InstrumentationKey=x')).toBe('https://dc.services.visualstudio.com/'));
});
