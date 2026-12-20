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
    organisationNotice: 'Notice from {organisation}',
  },
  nl: {
    label: { warn: 'Waarschuwing', block: 'Geblokkeerd' },
    youTried: 'Je probeerde te openen',
    useAlternative: 'Ga naar {alternative}',
    continue: 'Toch doorgaan',
    continueNote: 'Ga alleen door als je het zeker weet. Voer geen bedrijfs- of klantgegevens in.',
    acknowledge: 'Ik begrijp de risico’s en het AI-beleid',
    readMore: 'Lees het AI-beleid',
    help: 'Hulp nodig of denk je dat dit een vergissing is?',
    contactSupport: 'Neem contact op met de servicedesk',
    details: 'Gegevens voor de servicedesk',
    category: 'Categorie',
    rule: 'Regel',
    time: 'Tijd',
    organisationNotice: 'Melding van {organisation}',
  },
} satisfies Record<Locale, unknown>;

export function format(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}
