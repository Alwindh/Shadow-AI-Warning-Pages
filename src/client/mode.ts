import type { Mode } from './types';

function asMode(value: string | null | undefined): Mode | undefined {
  const v = (value || '').toLowerCase();
  return v === 'warn' || v === 'block' ? v : undefined;
}

/** Priority: ?mode=, then the /warn/ or /block/ path, then the gateway's own signal, then the profile default. */
export function pickMode(param: string | null, pathMode: string | null, fromGateway: Mode | undefined, fallback: string | null): Mode {
  return asMode(param) || asMode(pathMode) || fromGateway || asMode(fallback) || 'block';
}
