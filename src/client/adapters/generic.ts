import type { GatewayAdapter, GatewayContext } from '../types';
import { clean, hostAllowed, parseHttpUrl } from '../url';

/**
 * Vendor-neutral parameters, for any gateway, firewall, DNS filter or browser policy that can
 * redirect with a query string:
 *
 *   ?mode=warn|block&url=<blocked url>&category=<text>&rule=<text>&continue=<url>
 *
 * "continue" is only used when its host is listed in vendor.continueHosts, so the page can't be
 * abused as an open redirect.
 */
export function createGenericAdapter(continueHosts: string[]): GatewayAdapter {
  return {
    name: 'generic',
    parse(params) {
      const ctx: GatewayContext = {};
      const target = parseHttpUrl(params.get('url'));
      if (target) ctx.targetUrl = target.href;
      ctx.category = clean(params.get('category') ?? params.get('cat'));
      ctx.rule = clean(params.get('rule'));
      ctx.user = clean(params.get('user'));
      const cont = parseHttpUrl(params.get('continue'));
      if (cont && cont.protocol === 'https:' && hostAllowed(cont.hostname, continueHosts)) {
        ctx.continueUrl = cont.href;
      }
      return ctx;
    },
  };
}
