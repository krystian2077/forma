import type { Schemas } from '@forma/api';

import { appBundle } from '@/features/library';

import { toProgram } from './toProgram';

const [program] = appBundle().items('programs');
if (!program) throw new Error('the app carries ready plans');

describe('ready plans in English', () => {
  it('gives ready plans their English texts', () => {
    const file = program.data as unknown as Schemas['ProgramFile'];
    const english = toProgram(program.id, file, 'en');
    expect(english.why).toBe(file.why_en);
    expect(english.days[0]?.name).toBe(file.days[0]?.name_en);
    expect(toProgram(program.id, file).why).toBe(file.why_pl);
  });

  it('has an English text for every Polish one', () => {
    for (const { data } of appBundle().items('programs')) {
      const file = data as unknown as Schemas['ProgramFile'];
      expect([file.subtitle_en, file.why_en, file.safety_en].every(Boolean)).toBe(true);
      expect(file.days.every((day) => Boolean(day.name_en))).toBe(true);
    }
  });
});
