/** Parses an http(s) URL. Gateways sometimes leave out the scheme, so "example.com/x" is read as https. */
export function parseHttpUrl(value: string | null | undefined): URL | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (!v) return undefined;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : undefined;
  } catch {
    return undefined;
  }
}

/** Host name to show the user, without "www.". */
export function displayHost(url: string | undefined): string {
  const u = parseHttpUrl(url);
  return u ? u.hostname.replace(/^www\./, '') : '';
}

/** True when host equals one of the allowed hosts or is a subdomain of one. */
export function hostAllowed(host: string, allowed: string[]): boolean {
  const h = host.toLowerCase();
  return allowed.some((a) => {
    const x = a.toLowerCase();
    return h === x || h.endsWith(`.${x}`);
  });
}

/** Trims and caps a parameter value so a crafted URL can't flood the page or the logs. */
export function clean(value: string | null | undefined, max = 200): string | undefined {
  if (value == null) return undefined;
  const v = value.trim().slice(0, max);
  return v || undefined;
}
