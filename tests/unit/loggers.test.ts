import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAppInsightsLogger } from '../../src/client/loggers/appinsights';
import { createHttpLogger } from '../../src/client/loggers/http';

function captureBeacon() {
  const calls: { url: string; body: Promise<string> }[] = [];
  vi.stubGlobal('navigator', { sendBeacon: (url: string, blob: Blob) => (calls.push({ url, body: blob.text() }), true) });
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

describe('loggers', () => {
  it('sends an Application Insights event envelope to /v2/track', async () => {
    const calls = captureBeacon();
    createAppInsightsLogger('https://westeurope-5.in.applicationinsights.azure.com/', 'aaaa-bbbb').track({
      name: 'view',
      properties: { mode: 'warn', profile: 'default' },
    });
    expect(calls[0].url).toBe('https://westeurope-5.in.applicationinsights.azure.com/v2/track');
    const [env] = JSON.parse(await calls[0].body);
    expect(env.iKey).toBe('aaaa-bbbb');
    expect(env.name).toBe('Microsoft.ApplicationInsights.aaaabbbb.Event');
    expect(env.data).toEqual({
      baseType: 'EventData',
      baseData: { ver: 2, name: 'view', properties: { mode: 'warn', profile: 'default' } },
    });
  });

  it('falls back to fetch when sendBeacon is refused', () => {
    const fetch = vi.fn(() => Promise.resolve(new Response()));
    vi.stubGlobal('navigator', { sendBeacon: () => false });
    vi.stubGlobal('fetch', fetch);
    createHttpLogger('https://log.example.com/e').track({ name: 'continue', properties: {} });
    expect(fetch).toHaveBeenCalledWith('https://log.example.com/e', expect.objectContaining({ method: 'POST', keepalive: true }));
  });

  it('never throws', () => {
    vi.stubGlobal('navigator', {
      sendBeacon: () => {
        throw new Error('x');
      },
    });
    vi.stubGlobal('fetch', () => {
      throw new Error('y');
    });
    expect(() => createHttpLogger('https://log.example.com/e').track({ name: 'view', properties: {} })).not.toThrow();
  });
});
