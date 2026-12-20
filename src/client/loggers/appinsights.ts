import type { Logger, TelemetryEvent } from '../types';
import { send } from './send';

/**
 * Azure Application Insights, without the 40+ KB SDK: one small POST to the ingestion
 * endpoint's /v2/track per event, as the official JavaScript SDK does. Events appear in the
 * customEvents table with name "view", "continue", "alternative" or "read_more".
 */
export function createAppInsightsLogger(ingestionEndpoint: string, instrumentationKey: string): Logger {
  const url = `${ingestionEndpoint.replace(/\/?$/, '/')}v2/track`;
  const envelopeName = `Microsoft.ApplicationInsights.${instrumentationKey.replace(/-/g, '')}.Event`;
  return {
    track(event: TelemetryEvent) {
      const envelope = {
        name: envelopeName,
        time: new Date().toISOString(),
        iKey: instrumentationKey,
        tags: { 'ai.cloud.role': 'shadow-ai-warning-pages', 'ai.operation.name': event.properties.profile || '' },
        data: { baseType: 'EventData', baseData: { ver: 2, name: event.name, properties: event.properties } },
      };
      send(url, JSON.stringify([envelope]));
    },
  };
}
