import { z } from 'astro/zod';

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex colour such as #C2410C');
const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://'), 'Must be an https:// URL');
/** A URL, or an empty string to leave the link out. */
const optionalUrl = z.union([httpsUrl, z.literal('')]);

/** Supported languages. To add one, add it here, to src/i18n/ui.ts and to each profile. */
export const localeSchema = z.enum(['en']);
export type Locale = z.infer<typeof localeSchema>;

export const modeSchema = z.enum(['warn', 'block']);
export type Mode = z.infer<typeof modeSchema>;

/** Colours for one colour scheme. Contrast is checked at build time (see contrast.ts). */
const paletteSchema = z.object({
  background: hexColor,
  surface: hexColor,
  text: hexColor,
  mutedText: hexColor,
  /** Colour of the main ("use the approved tool") button. */
  primary: hexColor,
  primaryText: hexColor,
  /** Orange accent for warning pages. */
  warn: hexColor,
  /** Red accent for block pages. */
  block: hexColor,
});
export type Palette = z.infer<typeof paletteSchema>;

export const siteConfigSchema = z.object({
  brand: z.object({
    /** Shown in the header and page title. */
    organisation: z.string().min(1),
    /** Path to an SVG logo, relative to the project root. It is inlined, so keep it small. Empty: no header. */
    logo: z.string().default(''),
    light: paletteSchema,
    dark: paletteSchema,
  }),

  locales: z.array(localeSchema).min(1),
  defaultLocale: localeSchema,

  /** The approved alternative that users are pointed to. */
  alternative: z.object({
    name: z.string().min(1),
    url: httpsUrl,
  }),
  /** "Read more" link to the AI policy, an intranet article, etc. Empty string hides it. */
  readMore: z.object({ url: optionalUrl }),
  /**
   * Block pages only: a quiet link for users who need a blocked tool for their work to ask IT for a
   * review. The blocked site's host is added as `?site=` when known. Empty string hides it.
   */
  requestReview: z.object({ url: optionalUrl }).default({ url: '' }),
  /** Where users get help. Empty values are left out. */
  support: z.object({
    url: optionalUrl,
    email: z.union([z.string().email(), z.literal('')]),
  }),

  /** Which gateway sends users here. Decides how URL parameters are read and how "continue" works. */
  vendor: z.discriminatedUnion('name', [
    z.object({
      name: z.literal('zscaler'),
      /**
       * Your Zscaler cloud's gateway host, used for the caution "continue" request,
       * e.g. gateway.zscaler.net, gateway.zscalerone.net, gateway.zscalertwo.net,
       * gateway.zscalerthree.net, gateway.zscloud.net, gateway.zscalerbeta.net.
       */
      gateway: z.string().regex(/^gateway\.[a-z0-9.-]+$/i, 'Expected a host like gateway.zscalertwo.net'),
    }),
    z.object({
      name: z.literal('generic'),
      /** Hosts that a ?continue=<url> parameter may point to. Anything else is ignored (no open redirect). */
      continueHosts: z.array(z.string()).default([]),
    }),
  ]),

  /** Warn mode: user must tick "I understand" before the continue button works. */
  requireAcknowledgement: z.boolean().default(true),

  logging: z
    .object({
      provider: z.enum(['none', 'appinsights', 'http']),
      /** Application Insights connection string (provider appinsights). It is not a secret, but limit access with Entra ID auth or local auth off + a proxy if needed. */
      connectionString: z.string().default(''),
      /** Endpoint for provider http: receives a JSON POST per event. */
      endpoint: optionalUrl.default(''),
      /** Fraction of page views to log, 0 to 1. Use below 1 to cut cost at high volume. Clicks of a sampled-in view are always logged. */
      sampleRate: z.number().min(0).max(1).default(1),
      /** Send the user name from the gateway. Off by default for privacy (GDPR). */
      includeUser: z.boolean().default(false),
      /** Send the full blocked URL instead of just its host name. Off by default: URLs can hold personal data. */
      includeFullUrl: z.boolean().default(false),
    })
    .superRefine((l, ctx) => {
      if (l.provider === 'appinsights' && !/InstrumentationKey=/i.test(l.connectionString)) {
        ctx.addIssue({ code: 'custom', message: 'logging.connectionString needs an Application Insights connection string' });
      }
      if (l.provider === 'http' && !l.endpoint) {
        ctx.addIssue({ code: 'custom', message: 'logging.endpoint is required for provider "http"' });
      }
    }),
});

export type SiteConfigInput = z.input<typeof siteConfigSchema>;
export type SiteConfig = z.output<typeof siteConfigSchema>;

const textBlock = z.object({
  heading: z.object({ warn: z.string(), block: z.string() }),
  /** Paragraphs. {alternative} is replaced with the alternative's name, {site} with the blocked host. */
  body: z.object({ warn: z.array(z.string()).min(1), block: z.array(z.string()).min(1) }),
  /** Short reasons shown as a list under "Why this matters", for both modes. Keep it to 3 or 4. */
  reasons: z
    .array(
      z.object({
        icon: z.enum(['data', 'privacy', 'legal', 'accuracy', 'security']),
        title: z.string().min(1),
        text: z.string().min(1),
      }),
    )
    .max(5)
    .default([]),
});

export const profileSchema = z.object({
  /** Mode when the URL does not say. */
  defaultMode: modeSchema.default('block'),
  /** Override the site-wide alternative for this profile. */
  alternative: z.object({ name: z.string().min(1), url: httpsUrl }).optional(),
  readMore: z.object({ url: optionalUrl }).optional(),
  text: z.record(localeSchema, textBlock),
});
export type Profile = z.infer<typeof profileSchema>;
