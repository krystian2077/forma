import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { setDateLanguage } from '../format/format';

import en from './en.json';
import pl from './pl.json';

/** T-12. Polish is the default and the source; English has to have exactly the same keys. */
export const i18n = createInstance();

// Resources are bundled, so initialization is synchronous and texts are in the first frame.
void i18n.use(initReactI18next).init({
  lng: 'pl',
  fallbackLng: 'pl',
  resources: { pl: { translation: pl }, en: { translation: en } },
  initAsync: false,
  interpolation: { escapeValue: false },
});

// Dates follow the texts: "Środa, 9 grudnia" or "Wednesday, December 9".
i18n.on('languageChanged', setDateLanguage);

/** Which texts of `content/` to show: English drafts where they exist, Polish otherwise. */
export const contentLanguage = (): 'pl' | 'en' => (i18n.language === 'en' ? 'en' : 'pl');
