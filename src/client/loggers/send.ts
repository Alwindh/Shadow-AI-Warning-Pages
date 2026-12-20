/**
 * Fire-and-forget POST that survives navigation (the user usually leaves the page right after a click).
 * text/plain keeps it a "simple" CORS request: no preflight, so one request per event.
 */
export function send(url: string, body: string): void {
  try {
    const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
    if (navigator.sendBeacon && navigator.sendBeacon(url, blob)) return;
  } catch {
    /* fall through */
  }
  try {
    void fetch(url, {
      method: 'POST',
      body,
      keepalive: true,
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    }).catch(() => undefined);
  } catch {
    /* logging must never break the page */
  }
}
