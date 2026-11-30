import { FIRST_ANSWERS, fromParams, toggled, toParams, toRequest, type Answers } from './forMe';

const answers: Answers = {
  days: 5,
  minutes: 90,
  goal: 'strength',
  wanted: ['glutes', 'back'],
  groups: ['barbell', 'machine'],
  limits: ['knees'],
};

it('answers survive the address', () => {
  expect(fromParams(toParams(answers))).toEqual(answers);
  expect(fromParams(toParams(FIRST_ANSWERS))).toEqual(FIRST_ANSWERS);
});

it.each([
  [{}, { days: 3, minutes: 60, goal: 'physique', wanted: [], groups: [], limits: [] }],
  [
    { days: '9', minutes: 'x', goal: 'money' },
    { days: 3, minutes: 60, goal: 'physique' },
  ],
  [{ wanted: 'glutes,wings,back,legs' }, { wanted: ['glutes', 'back'] }],
  [
    { limits: 'ego', groups: 'sauna,band' },
    { limits: [], groups: ['band'] },
  ],
])('%j', (params, expected) => {
  expect(fromParams(params)).toMatchObject(expected);
});

it('a group of equipment is everything that belongs to it', () => {
  expect(toRequest(answers)).toEqual({
    days: 5,
    minutes: 90,
    goal: 'strength',
    priority: ['glutes', 'back'],
    equipment: ['barbell', 'ez_bar', 'machine'],
    limits: ['knees'],
  });
});

it('toggles', () => {
  expect(toggled([1, 2], 2)).toEqual([1]);
  expect(toggled([1], 2)).toEqual([1, 2]);
});
