import { OWN, recognize, type Match } from './pasted';

const amount = { sets: 3, reps: [10, 10] as const, durationS: null };
const line = (name: string, hasAmount = true) => ({
  name,
  amount: hasAmount ? amount : null,
  grams: null,
});
const match = (name: string): Match<{ readonly id: string }> => {
  if (name === 'rdl') return { kind: 'sure', exercise: { id: 'rdl' } };
  if (name === 'wiosło') return { kind: 'unsure', candidates: [{ id: 'row' }, { id: 'cable' }] };
  return { kind: 'unknown' };
};
const day = (...exercises: ReturnType<typeof line>[]) => ({
  name: 'Góra',
  weekdays: [1],
  exercises,
});
const told = (days: ReturnType<typeof recognize>) =>
  days.map(({ lines }) => lines.map(({ chosen }) => chosen));

it('takes what is sure, the likeliest of what is not, and makes the rest', () => {
  const days = [day(line('rdl'), line('wiosło'), line('coś mojego'))];
  expect(told(recognize(days, match, new Map()))).toEqual([['rdl', 'row', OWN]]);
});

it('the person decides', () => {
  const days = [day(line('rdl'), line('wiosło'))];
  const [first] = recognize(days, match, new Map());
  const key = first?.lines[1]?.key ?? '';
  expect(told(recognize(days, match, new Map([[key, 'cable']])))).toEqual([['rdl', 'cable']]);
});

it('a line without numbers counts only when it surely is an exercise', () => {
  const days = [day(line('rdl', false), line('wiosło', false), line('Hej, to plan', false))];
  expect(told(recognize(days, match, new Map()))).toEqual([['rdl']]);
});

it('a day in which nothing was recognized is left out', () => {
  expect(recognize([day(line('Hej', false))], match, new Map())).toEqual([]);
});

it('the same line twice can be decided apart', () => {
  const [first] = recognize([day(line('wiosło'), line('wiosło'))], match, new Map());
  expect(new Set(first?.lines.map(({ key }) => key)).size).toBe(2);
});
