/** Picks the page language: ?lang= first, then the browser's preferred languages, then the default. */
export function pickLocale(
  param: string | null,
  browser: readonly string[] | undefined,
  supported: readonly string[],
  fallback: string,
): string {
  const candidates = [param || '', ...(browser || [])];
  for (const c of candidates) {
    const base = c.toLowerCase().split(/[-_]/)[0];
    if (supported.indexOf(base) !== -1) return base;
  }
  return fallback;
}
