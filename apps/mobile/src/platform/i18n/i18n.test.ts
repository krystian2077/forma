import en from './en.json';
import { i18n } from './i18n';
import pl from './pl.json';

const textsOf = (node: object, path = ''): [string, string][] =>
  Object.entries(node).flatMap(([key, value]: [string, unknown]) =>
    typeof value === 'object' && value !== null
      ? textsOf(value, `${path}${key}.`)
      : [[path + key, String(value)] as [string, string]],
  );

const variablesOf = (text: string) => [...text.matchAll(/{{\s*(\w+)/g)].map(([, name]) => name);

describe('translations', () => {
  const english = new Map(textsOf(en));

  it('have the same keys in both languages', () => {
    expect([...english.keys()].sort()).toEqual(
      textsOf(pl)
        .map(([key]) => key)
        .sort(),
    );
  });

  it.each(textsOf(pl))('%s has the same variables and is not empty', (key, polish) => {
    const text = english.get(key) ?? '';
    expect(variablesOf(text).sort()).toEqual(variablesOf(polish).sort());
    expect(text.trim() && polish.trim()).toBeTruthy();
  });

  it('switch at once', () => {
    void i18n.changeLanguage('en');
    expect(i18n.t('tabs.workout')).toBe('Workout');
    void i18n.changeLanguage('pl');
    expect(i18n.t('tabs.workout')).toBe('Trening');
  });
});
