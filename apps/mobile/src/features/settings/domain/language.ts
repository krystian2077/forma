export type Language = 'pl' | 'en';

const DEFAULT: Language = 'pl';

/** Polish unless the person chose otherwise; "like the system" covers the two we speak. */
export function languageFor(
  locale: 'pl' | 'en' | 'system' | null,
  systemLanguages: readonly (string | null)[],
): Language {
  if (locale === null) return DEFAULT;
  if (locale !== 'system') return locale;
  const spoken = systemLanguages.find((code) => code === 'pl' || code === 'en');
  return spoken === 'pl' || spoken === 'en' ? spoken : 'en';
}
