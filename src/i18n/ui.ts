import type { Locale } from '../config/schema';

/** Shared interface texts. Page-specific texts (headings, explanation) live in /profiles. */
export const ui = {
  en: {
    label: { warn: 'Warning', block: 'Blocked' },
    youTried: 'You tried to open',
    useAlternative: 'Go to {alternative}',
    continue: 'Continue anyway',
    continueNote: 'Only continue if you are sure. Do not enter company or customer information.',
    acknowledge: 'I understand the risks and the AI policy',
    readMore: 'Read the AI policy',
    help: 'Need help or think this is a mistake?',
    contactSupport: 'Contact the service desk',
    details: 'Details for the service desk',
    category: 'Category',
    rule: 'Rule',
    time: 'Time',
    page: 'Page',
    whyTitle: 'Why this matters',
    continuing: 'Continuing…',
    continuingTo: 'Continuing to {site}…',
    copyDetails: 'Copy details',
    copied: 'Details copied. Paste them into your service desk request.',
    copyFailed: 'Copying did not work. Select the details above and copy them.',
  },
} satisfies Record<Locale, unknown>;

export function format(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}
