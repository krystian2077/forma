import { stepDownFor, stepFor } from './weightStep';

describe('stepFor', () => {
  it.each([
    ['barbell', 60_000, 2_500],
    ['ez_bar', 20_000, 2_500],
    ['smith', 40_000, 2_500],
    ['machine', 45_000, 2_500],
    ['cable', 5_000, 2_500],
    ['dumbbell', 9_000, 1_000],
    ['dumbbell', 9_999, 1_000],
    ['dumbbell', 10_000, 2_000],
    ['dumbbell', 24_000, 2_000],
    ['kettlebell', 16_000, 4_000],
    ['kettlebell', 4_000, 4_000],
    ['bodyweight', 10_000, 2_500],
    ['', 10_000, 2_500],
  ])('%s at %i g moves by %i g', (equipment, grams, step) => {
    expect(stepFor(equipment, grams)).toBe(step);
  });
});

describe('stepDownFor', () => {
  it.each([
    ['dumbbell', 10_000, 1_000],
    ['dumbbell', 12_000, 2_000],
    ['dumbbell', 8_000, 1_000],
    ['barbell', 60_000, 2_500],
    ['kettlebell', 16_000, 4_000],
  ])('%s from %i g goes down by %i g', (equipment, grams, step) => {
    expect(stepDownFor(equipment, grams)).toBe(step);
  });
});
