import { MUSCLES } from '@/core/domain/Muscle';
import { BACK, FRONT } from '@/ui/body/bodyShapes';

// The design system may not import the domain, so this is the place that keeps them together.
it('the map of the body has every muscle of docs/07 and no other', () => {
  const drawn = new Set([...Object.keys(FRONT), ...Object.keys(BACK)]);
  expect([...drawn].sort()).toEqual([...MUSCLES].sort());
});
