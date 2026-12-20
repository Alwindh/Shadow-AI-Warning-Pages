# Other gateways

## Generic parameters

Set `vendor: { name: 'generic', continueHosts: [...] }` in `site.config.ts`. Any gateway, firewall, DNS filter or browser policy that can redirect to a URL with a query string can then use:

```
https://aiwarning.example.com/?mode=warn&url=<blocked url>&category=<text>&rule=<text>&continue=<url>
```

`continue` is only used when it is `https` and its host is in `continueHosts` (or a subdomain of one). That stops the page from being used as an open redirect.

Without parameters the page still works: for example, a DNS sinkhole or Edge's `URLBlocklist` policy that just shows `https://aiwarning.example.com/` gets the block page.

## Adding an adapter

An adapter turns a vendor's URL parameters into a `GatewayContext`. See `src/client/types.ts`.

1. Add `src/client/adapters/<vendor>.ts` exporting `create<Vendor>Adapter(...)`, following `zscaler.ts`.
2. Add the vendor and its settings to the `vendor` union in `src/config/schema.ts`.
3. Map it in `runtimeConfig()` in `src/build/client-bundle.ts` and in `adapter()` in `src/client/main.ts`.
4. Add unit tests in `tests/unit/adapters.test.ts`.

Only the configured adapter ends up in the page; the others are dropped at build time.
