import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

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
