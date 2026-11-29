import { bundledExercises } from '../testing/bundledExercises';
import type { Exercise } from '../domain/Exercise';
import { ExerciseSearch } from '../domain/search/ExerciseSearch';
import { compact, normalize } from '../domain/search/normalize';
import * as similarity from '../domain/search/similarity';
import { isWithin, overlap, trigrams } from '../domain/search/similarity';

const exercises = bundledExercises();
const search = new ExerciseSearch(exercises);
const find = (text: string) => search.find(text).map(({ key }) => key);

describe('normalize', () => {
  it.each([
    ['Ściąganie drążka (lat pulldown)', 'sciaganie drazka lat pulldown'],
    ['ZAŻÓŁĆ GĘŚLĄ JAŹŃ', 'zazolc gesla jazn'],
    ['  T-bar   row ', 't bar row'],
    // The same letters typed as a base and a combining accent.
    ['ściąganie', 'sciaganie'],
    ['café', 'cafe'],
    ['!!!', ''],
  ])('%s', (text, expected) => expect(normalize(text)).toBe(expected));

  it('can drop the spaces', () => expect(compact('lat pull down')).toBe('latpulldown'));
});

describe('isWithin', () => {
  it.each([
    ['', 'abc', 3],
    ['abc', 'abc', 0],
    ['pulldown', 'puldown', 1],
    ['biceps', 'bicpes', 1],
    ['kot', 'pies', 4],
    ['ca', 'abc', 3],
  ])('%s → %s is %s', (a, b, expected) => {
    for (const [one, two] of [
      [a, b],
      [b, a],
    ] as const) {
      expect(isWithin(one, two, expected)).toBe(true);
      expect(isWithin(one, two, expected + 1)).toBe(true);
      expect(isWithin(one, two, expected - 1)).toBe(false);
    }
  });
});

describe('overlap', () => {
  it('goes from nothing to everything', () => {
    expect(overlap(trigrams('squat'), trigrams('squat'))).toBe(1);
    expect(overlap(trigrams('squat'), trigrams('bench'))).toBe(0);
    expect(overlap(trigrams(''), trigrams('squat'))).toBe(0);
  });
});

describe('searching the real library', () => {
  // The first four come from the definition of done of Session 4.
  it.each([
    ['ściąganie drążka', 'lat_pulldown'],
    ['lat pulldown', 'lat_pulldown'],
    ['wycisk na barki', 'machine_shoulder_press'],
    ['latpuldown', 'lat_pulldown'],
    ['sciaganie drazka', 'lat_pulldown'],
    ['LAT PULLDOWN', 'lat_pulldown'],
    ['rdl', 'romanian_deadlift'],
    ['hip thrust', 'machine_hip_thrust'],
    ['biceps uginanie', 'ez_bar_curl'],
    ['przysiad bułgarski', 'smith_bulgarian_split_squat'],
    ['pszysiad', 'back_squat'],
    ['przysaid', 'back_squat'],
    ['martwy ciąg', 'deadlift'],
    ['suwnica', 'leg_press'],
    ['pompki', 'push_up'],
    ['deska', 'plank'],
    ['wyciskanie hantli', 'dumbbell_bench_press'],
    ['ławka', 'bench_press'],
    ['wioslowanie', 'barbell_row'],
    ['kickbak', 'cable_kickback'],
    ['modlitewnk', 'preacher_curl'],
    ['bieznia', 'treadmill'],
  ])('%s finds %s first', (text, expected) => expect(find(text)[0]).toBe(expected));

  // Seen on the phone: an alias used to win over the name people see in the list.
  it('puts a name before an alias', () => {
    const [first] = search.find('wio');
    expect(first?.namePl).toMatch(/^Wiosłowanie/);
    expect(find('wio')).toContain('seated_cable_row_v');
  });

  it('does not answer "lat" with something easier', () => {
    expect(find('lat')).not.toContain('incline_push_up');
  });

  it('matches words in any order', () => {
    expect(find('hantli wznosy bokiem')[0]).toBe('lateral_raise');
  });

  it('narrows down while typing', () => {
    for (const typed of ['wz', 'wzn', 'wznosy', 'wznosy b', 'wznosy bok']) {
      expect(find(typed)).toContain('lateral_raise');
    }
  });

  it('lists everything for an empty query, the most popular first', () => {
    expect(find('  ')).toHaveLength(exercises.length);
    expect(find('')[0]).toBe('lat_pulldown');
  });

  it.each(['xyzxyz', 'qqqq', '🏋️'])('finds nothing for %s', (text) => {
    // A text without letters is an empty query.
    expect(find(text)).toHaveLength(normalize(text) ? 0 : exercises.length);
  });

  it('finds every exercise under each of its names', () => {
    for (const { key, namePl, nameEn, aliases } of exercises) {
      for (const name of [namePl, nameEn, ...aliases]) {
        expect([name, find(name).slice(0, 3).includes(key)]).toEqual([name, true]);
      }
    }
  });

  // A clock would measure the machine, so the work is counted instead.
  it('compares each pair of words once and only where nothing matches literally', () => {
    const compare = jest.spyOn(similarity, 'isWithin');
    search.find('wyciskaine hantli na skosei');
    const pairs = compare.mock.calls.map(([typed, word]) => `${typed} ${word}`);
    expect(new Set(pairs).size).toBe(pairs.length);
    compare.mockClear();
    new ExerciseSearch(exercises.filter(({ key }) => key === 'lat_pulldown')).find('lat');
    expect(compare).not.toHaveBeenCalled();
    compare.mockRestore();
  });
});

describe('the order of matches', () => {
  const make = (key: string, namePl: string, rest: Partial<Exercise> = {}): Exercise => ({
    ...(exercises[0] as Exercise),
    key,
    namePl,
    nameEn: 'zzz',
    popularity: 50,
    aliases: [],
    ...rest,
  });
  const order = (text: string, ...list: Exercise[]) =>
    new ExerciseSearch(list).find(text).map(({ key }) => key);

  it('prefers exact, then the beginning, then words, then the inside, then typos', () => {
    const list = [
      make('typo', 'brzych', { popularity: 100 }),
      make('inside', 'nadbrzuch', { popularity: 100 }),
      make('word', 'mocny brzuch', { popularity: 100 }),
      make('starts', 'brzuchy', { popularity: 1 }),
      make('exact', 'brzuch', { popularity: 0 }),
    ];
    expect(order('brzuch', ...list)).toEqual(['exact', 'starts', 'word', 'inside', 'typo']);
  });

  it('prefers the popular one of two equals, then the key', () => {
    const list = [
      make('b', 'brzuch', { popularity: 10 }),
      make('a', 'brzuch', { popularity: 10 }),
      make('c', 'brzuch', { popularity: 90 }),
    ];
    expect(order('brzuch', ...list)).toEqual(['c', 'a', 'b']);
  });

  it('prefers a name among equal matches, but never over a better match of an alias', () => {
    const named = make('named', 'brzuchy', { popularity: 1 });
    const alias = make('alias', 'inne', { popularity: 99, aliases: ['brzuchy'] });
    const exact = make('exact', 'inne', { popularity: 1, aliases: ['brzuch'] });
    expect(order('brzuch', alias, named, exact)).toEqual(['exact', 'named', 'alias']);
  });

  it('counts an alias like a name', () => {
    expect(
      order('kaptury', make('a', 'inne'), make('b', 'szrugsy', { aliases: ['kaptury'] })),
    ).toEqual(['b']);
  });

  // Each pair can be found in one way only.
  it.each([
    ['a typo and a missing space', 'abxcd', 'ab cd'],
    ['a missing letter', 'plnk', 'plank'],
    ['two typos in a long word', 'oxwodzexie', 'odwodzenie'],
    ['a typo next to a beginning of a word', 'abxd ef', 'abcd efghijklmnop'],
    ['a different ending', 'prostowania ramionami', 'prostowanie ramion'],
  ])('forgives %s', (_, typed, name) => {
    expect(order(typed, make('a', name))).toEqual(['a']);
  });

  it('does not forgive typos in very short words', () => {
    expect(order('rdk', make('a', 'rdl'))).toEqual([]);
  });

  it('forgives one letter in a short word and two in a long one', () => {
    expect(order('nogx', make('a', 'nogi'))).toEqual(['a']);
    expect(order('nxgx', make('a', 'nogi'))).toEqual([]);
    expect(order('odwodzxnxe', make('a', 'odwodzenie'))).toEqual(['a']);
  });
});
