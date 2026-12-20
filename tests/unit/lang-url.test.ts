import { describe, expect, it } from 'vitest';
import { pickLocale } from '../../src/client/lang';
import { displayHost, hostAllowed } from '../../src/client/url';

describe('pickLocale', () => {
  const s = ['nl', 'en'];
  it('prefers ?lang=', () => expect(pickLocale('nl', ['en-US'], s, 'en')).toBe('nl'));
  it('uses browser languages in order', () => expect(pickLocale(null, ['de-DE', 'nl-BE', 'en'], s, 'en')).toBe('nl'));
  it('falls back to the default', () => expect(pickLocale('fr', ['de'], s, 'en')).toBe('en'));
});

describe('url helpers', () => {
  it('shows the host without www', () => expect(displayHost('https://www.chatgpt.com/x')).toBe('chatgpt.com'));
  it('matches subdomains, not look-alikes', () => {
    expect(hostAllowed('a.b.com', ['b.com'])).toBe(true);
    expect(hostAllowed('ab.com', ['b.com'])).toBe(false);
  });
});
