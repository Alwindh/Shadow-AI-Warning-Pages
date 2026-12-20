# Logging

Off by default. When on, each page view and click sends one small event from the browser.

| Event         | When                             |
| ------------- | -------------------------------- |
| `view`        | Page shown                       |
| `alternative` | Clicked the approved alternative |
| `continue`    | Clicked "Continue anyway"        |
| `read_more`   | Clicked the policy link          |

Properties: `mode`, `profile`, `locale`, `vendor`, `host` (only the host name), `category`, `rule` and `canContinue`. The full URL and user name are only added when you turn on `includeFullUrl` or `includeUser`. Check this with your privacy officer first, because both can be personal data under GDPR.

## Azure Application Insights

```ts
logging: {
  provider: 'appinsights',
  connectionString: 'InstrumentationKey=...;IngestionEndpoint=https://westeurope-5.in.applicationinsights.azure.com/;...',
  sampleRate: 1,
}
```

- Events go to the `customEvents` table, without the 40 KB+ Application Insights SDK.
- Use an EU region (for example West Europe) to keep data in the EU.
- The connection string is not a secret, but anyone who views the page source can send events to it. Lower `sampleRate` at high volume to control cost.
- Allow the ingestion host in Zscaler, or the events are blocked.

Example queries:

```kusto
// Views and choices per day
customEvents
| where timestamp > ago(30d)
| summarize count() by name, bin(timestamp, 1d)

// Most visited unapproved tools
customEvents
| where name == "view"
| summarize views = count() by host = tostring(customDimensions.host)
| top 20 by views

// How often a warning leads to the approved tool instead of continuing
customEvents
| where tostring(customDimensions.mode) == "warn" and name in ("continue", "alternative")
| summarize count() by name
```

## Another endpoint

```ts
logging: { provider: 'http', endpoint: 'https://logs.example.com/ai-warning' }
```

Each event is a POST with a JSON body (`{"name","time","properties"}`) sent as `text/plain`, so the browser sends it without a CORS preflight. The endpoint must allow CORS from the page's origin. To add a provider, copy `src/client/loggers/http.ts`.
