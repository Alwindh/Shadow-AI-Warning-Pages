import type { GatewayAdapter, GatewayContext, Mode } from '../types';
import { clean, parseHttpUrl } from '../url';

/**
 * Zscaler Internet Access, "custom" (externally hosted) end-user notifications.
 *
 * Zscaler redirects to this page and appends: url, cat, reason, reasoncode, rule, action, kind,
 * referer, timebound, user, zsq (and sometimes lang). To let the user continue past a Caution,
 * the page sends the browser to https://<gateway>/_sm_ctn with _sm_url, _sm_rid and _sm_cat.
 * _sm_rid is the part of zsq before the literal text "zsq".
 *
 * Mode: an explicit ?mode= wins (handled in main.ts). Otherwise "action" containing caution/warn/coach
 * means warn, and any other action means block. Tip: configure the caution URL with ?mode=warn.
 */
export function createZscalerAdapter(gateway: string): GatewayAdapter {
  return {
    name: 'zscaler',
    parse(params) {
      const ctx: GatewayContext = {};
      const target = parseHttpUrl(params.get('url'));
      if (target) ctx.targetUrl = target.href;
      ctx.category = clean(params.get('cat'));
      ctx.rule = clean(params.get('rule'));
      ctx.user = clean(params.get('user'));

      const action = (params.get('action') || '').toLowerCase();
      let mode: Mode | undefined;
      if (/caution|warn|coach/.test(action)) mode = 'warn';
      else if (action) mode = 'block';
      ctx.mode = mode;

      const zsq = params.get('zsq');
      if (target && zsq) {
        const rid = zsq.split('zsq')[0];
        if (rid) {
          const q = new URLSearchParams();
          q.set('_sm_url', target.href);
          q.set('_sm_rid', rid);
          q.set('_sm_cat', params.get('cat') || '');
          ctx.continueUrl = `https://${gateway}/_sm_ctn?${q.toString()}`;
        }
      }
      return ctx;
    },
  };
}
