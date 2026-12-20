import { describe, expect, it } from 'vitest';
import { pickMode } from '../../src/client/mode';

describe('pickMode', () => {
  it('?mode= wins over everything', () => expect(pickMode('warn', 'block', 'block', 'block')).toBe('warn'));
  it('then the /warn/ or /block/ path', () => expect(pickMode(null, 'block', 'warn', 'warn')).toBe('block'));
  it('then the gateway', () => expect(pickMode(null, null, 'warn', 'block')).toBe('warn'));
  it('then the profile default', () => expect(pickMode(null, null, undefined, 'warn')).toBe('warn'));
  it('ignores junk and falls back to block', () => expect(pickMode('maybe', 'x', undefined, null)).toBe('block'));
  it('is case-insensitive', () => expect(pickMode('WARN', null, undefined, null)).toBe('warn'));
});
