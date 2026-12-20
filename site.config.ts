import type { SiteConfigInput } from './src/config/schema';

/**
 * Everything an organisation changes lives here (plus the texts in /profiles).
 * The build validates this file and fails with a clear message when something is wrong,
 * including colour pairs that would not be readable (WCAG AA contrast).
 */
const config: SiteConfigInput = {
  brand: {
    // Used inside sentences, e.g. "keeps your data within the company". Use a name like 'Acme' or keep 'the company'.
    organisation: 'the company',
    // Optional SVG logo, e.g. 'brand/logo.svg'. When set, a header with logo and organisation name is shown.
    logo: '',
    light: {
      background: '#F3F4F6',
      surface: '#FFFFFF',
      text: '#111827',
      mutedText: '#4B5563',
      primary: '#0F5FA6',
      primaryText: '#FFFFFF',
      warn: '#C2410C',
      block: '#B91C1C',
    },
    dark: {
      background: '#0B0F14',
      surface: '#161B22',
      text: '#F3F4F6',
      mutedText: '#AEB6C2',
      primary: '#7CC0F5',
      primaryText: '#0B0F14',
      warn: '#FB923C',
      block: '#F87171',
    },
  },

  locales: ['en'],
  defaultLocale: 'en',

  alternative: {
    name: 'Microsoft 365 Copilot',
    url: 'https://m365.cloud.microsoft/chat',
  },
  // TODO: point to your AI policy or news post. An empty string hides the link.
  readMore: { url: 'https://intranet.example.com/ai-policy' },
  // TODO: point to the form or ticket page where users ask IT to review a blocked tool.
  // Shown quietly on block pages only. An empty string hides it.
  requestReview: { url: 'https://intranet.example.com/request-ai-tool-review' },
  support: { url: '', email: '' },

  vendor: { name: 'zscaler', gateway: 'gateway.zscalertwo.net' },
  // vendor: { name: 'generic', continueHosts: ['proxy.example.com'] },

  requireAcknowledgement: true,

  logging: {
    provider: 'none',
    // provider: 'appinsights',
    // connectionString: 'InstrumentationKey=...;IngestionEndpoint=https://westeurope-5.in.applicationinsights.azure.com/;...',
    sampleRate: 1,
    includeUser: false,
    includeFullUrl: false,
  },
};

export default config;
