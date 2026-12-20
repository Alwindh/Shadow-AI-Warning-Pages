import type { Logger, TelemetryEvent } from '../types';
import { send } from './send';

/**
 * Any HTTPS endpoint (Azure Function, Logic App, Splunk HEC behind a proxy, Elastic, ...).
 * Body: {"name":"view","time":"<ISO>","properties":{...}} sent as text/plain JSON.
 * The endpoint must allow CORS from the page's origin.
 */
export function createHttpLogger(endpoint: string): Logger {
  return {
    track(event: TelemetryEvent) {
      send(endpoint, JSON.stringify({ name: event.name, time: new Date().toISOString(), properties: event.properties }));
    },
  };
}
