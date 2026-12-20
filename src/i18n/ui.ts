import type { Locale } from '../config/schema';

/** Shared interface texts. Page-specific texts (headings, explanation) live in /profiles. */
export const ui = {
  en: {
    label: { warn: 'Warning', block: 'Blocked' },
    youTried: 'You tried to open',
    useAlternative: 'Go to {alternative}',
    continue: 'Continue anyway',
    continueNote: 'Only continue if you are sure, and never enter company or customer data.',
    acknowledge: 'I understand the risks',
    readMore: 'Read the AI policy',
    help: 'Need help or think this is a mistake?',
    contactSupport: 'Contact the service desk',
    reviewPrompt: 'Need this tool for your work?',
    requestReview: 'Request a review',
    whyTitle: 'Why this tool is restricted',
    continuing: 'Continuing…',
    continuingTo: 'Continuing to {site}…',
  },
} satisfies Record<Locale, unknown>;

export function format(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}
