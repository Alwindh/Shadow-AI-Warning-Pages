export type Mode = 'warn' | 'block';

/** What a gateway tells us about the request, in vendor-neutral form. */
export interface GatewayContext {
  /** Mode the gateway asked for, if it says. */
  mode?: Mode;
  /** The URL the user tried to open. */
  targetUrl?: string;
  /** Gateway URL category, e.g. "Generative AI". */
  category?: string;
  /** Policy or rule that matched. */
  rule?: string;
  /** User name, only passed on when logging.includeUser is on. */
  user?: string;
  /** Where "continue anyway" sends the user. Only set when it is safe. */
  continueUrl?: string;
}

/** Turns the page's URL parameters into a GatewayContext. One per vendor. */
export interface GatewayAdapter {
  name: string;
  parse(params: URLSearchParams): GatewayContext;
}

export interface TelemetryEvent {
  name: 'view' | 'continue' | 'alternative' | 'read_more';
  properties: Record<string, string>;
}

/** Sends telemetry. Must never throw and never block the page. */
export interface Logger {
  track(event: TelemetryEvent): void;
}

/** The part of site.config that the browser needs. Injected at build time. */
export interface RuntimeConfig {
  locales: string[];
  defaultLocale: string;
  vendor:
    | { name: 'zscaler'; gateway: string }
    | { name: 'generic'; continueHosts: string[] };
  requireAcknowledgement: boolean;
  logging: {
    provider: 'none' | 'appinsights' | 'http';
    endpoint: string;
    instrumentationKey: string;
    sampleRate: number;
    includeUser: boolean;
    includeFullUrl: boolean;
  };
}
