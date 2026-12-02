import { changeRestSetting, REST_BY_EXERCISE, restOf } from './Rest';

it('the plan is stronger than the setting, the setting than the exercise', () => {
  expect(restOf({ planned: 75, setting: 90, isCompound: true })).toBe(75);
  expect(restOf({ planned: 0, setting: 90, isCompound: true })).toBe(0);
  expect(restOf({ planned: null, setting: 90, isCompound: true })).toBe(90);
  expect(restOf({ planned: null, setting: 0, isCompound: true })).toBe(0);
  expect(restOf({ planned: null, setting: REST_BY_EXERCISE, isCompound: true })).toBe(180);
  expect(restOf({ planned: null, setting: REST_BY_EXERCISE, isCompound: false })).toBe(120);
});

it('goes down to none and then to the one of the exercise, and back', () => {
  expect(changeRestSetting(60, -1, 900)).toBe(30);
  expect(changeRestSetting(0, -1, 900)).toBe(REST_BY_EXERCISE);
  expect(changeRestSetting(REST_BY_EXERCISE, -1, 900)).toBe(REST_BY_EXERCISE);
  expect(changeRestSetting(REST_BY_EXERCISE, 1, 900)).toBe(0);
  expect(changeRestSetting(900, 1, 900)).toBe(900);
});
