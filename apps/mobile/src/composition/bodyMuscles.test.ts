import { MUSCLES } from '@/core/domain/Muscle';
import { FIGURES, SHAPES } from '@/ui/body/bodyShapes';

// The design system may not import the domain, so this is the place that keeps them together.
it.each(FIGURES)('the %s body has every muscle of docs/07 and no other', (figure) => {
  const { front, back } = SHAPES[figure];
  const drawn = new Set([...Object.keys(front), ...Object.keys(back)]);
  // `other` is what the app never trains by name, e.g. the forehead or the hand.
  drawn.delete('other');
  expect([...drawn].sort()).toEqual([...MUSCLES].sort());
});
