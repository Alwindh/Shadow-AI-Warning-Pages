import { describe, expect, it } from 'vitest';
import { createZscalerAdapter } from '../../src/client/adapters/zscaler';
import { createGenericAdapter } from '../../src/client/adapters/generic';

const zscaler = createZscalerAdapter('gateway.zscalertwo.net');
const q = (s: string) => new URLSearchParams(s);

describe('zscaler adapter', () => {
  it('reads the blocked URL, category and rule', () => {
    const ctx = zscaler.parse(q('url=https%3A%2F%2Fchatgpt.com%2Fc%2F1&cat=Generative%20AI&rule=12&reason=x'));
    expect(ctx).toMatchObject({ targetUrl: 'https://chatgpt.com/c/1', category: 'Generative AI', rule: '12' });
  });

  it('accepts a URL without scheme', () => {
    expect(zscaler.parse(q('url=grok.com/chat')).targetUrl).toBe('https://grok.com/chat');
  });

  it('builds the caution continue URL from zsq', () => {
    const ctx = zscaler.parse(q('url=https%3A%2F%2Fgrok.com%2F&cat=GenAI&zsq=RID123zsqTAIL'));
    const u = new URL(ctx.continueUrl!);
    expect(u.origin).toBe('https://gateway.zscalertwo.net');
    expect(u.pathname).toBe('/_sm_ctn');
    expect(u.searchParams.get('_sm_url')).toBe('https://grok.com/');
    expect(u.searchParams.get('_sm_rid')).toBe('RID123');
    expect(u.searchParams.get('_sm_cat')).toBe('GenAI');
  });

  it('cannot continue without zsq or url', () => {
    expect(zscaler.parse(q('url=https%3A%2F%2Fgrok.com')).continueUrl).toBeUndefined();
    expect(zscaler.parse(q('zsq=abc')).continueUrl).toBeUndefined();
  });

  it('maps action to a mode', () => {
    expect(zscaler.parse(q('action=caution')).mode).toBe('warn');
    expect(zscaler.parse(q('action=Block')).mode).toBe('block');
    expect(zscaler.parse(q('')).mode).toBeUndefined();
  });

  it('ignores javascript: and other non-http URLs', () => {
    expect(zscaler.parse(q('url=javascript%3Aalert(1)&zsq=a')).targetUrl).toBeUndefined();
    expect(zscaler.parse(q('url=javascript%3Aalert(1)&zsq=a')).continueUrl).toBeUndefined();
  });

  it('caps very long values', () => {
    expect(zscaler.parse(q(`cat=${'a'.repeat(5000)}`)).category!.length).toBe(200);
  });
});

describe('generic adapter', () => {
  const generic = createGenericAdapter(['proxy.example.com']);

  it('allows continue only to listed hosts over https', () => {
    expect(generic.parse(q('continue=https%3A%2F%2Fproxy.example.com%2Fok')).continueUrl).toBe('https://proxy.example.com/ok');
    expect(generic.parse(q('continue=https%3A%2F%2Fa.proxy.example.com%2Fok')).continueUrl).toBe('https://a.proxy.example.com/ok');
    expect(generic.parse(q('continue=https%3A%2F%2Fevil.com%2F')).continueUrl).toBeUndefined();
    expect(generic.parse(q('continue=https%3A%2F%2Fproxy.example.com.evil.com%2F')).continueUrl).toBeUndefined();
    expect(generic.parse(q('continue=http%3A%2F%2Fproxy.example.com%2F')).continueUrl).toBeUndefined();
  });

  it('reads category or cat', () => {
    expect(generic.parse(q('category=AI')).category).toBe('AI');
    expect(generic.parse(q('cat=AI')).category).toBe('AI');
  });
});
