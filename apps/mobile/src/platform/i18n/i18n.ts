import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import pl from './pl.json';

/** T-12. English joins in Session 15; until then Polish is the only resource. */
export const i18n = createInstance();

// Resources are bundled, so initialization is synchronous and texts are in the first frame.
void i18n.use(initReactI18next).init({
  lng: 'pl',
  fallbackLng: 'pl',
  resources: { pl: { translation: pl } },
  initAsync: false,
  interpolation: { escapeValue: false },
});
