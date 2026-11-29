import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { violations, type RuledExercise, type RuledProgram } from './planRules';

const CONTENT = path.resolve(__dirname, '../../../../../../content');

const read = <T>(...parts: string[]): T =>
  JSON.parse(readFileSync(path.join(CONTENT, ...parts), 'utf8')) as T;

interface Cases {
  readonly exercises: Record<string, RuledExercise>;
  readonly cases: { name: string; program: RuledProgram; expected: string[] }[];
}

describe('the rules of programs', () => {
  const { exercises, cases } = read<Cases>('rules_cases.json');

  it.each(cases.map((one) => [one.name, one] as const))('%s', (_, { program, expected }) => {
    expect(violations(program, exercises)).toEqual(expected);
  });

  it('accept every program we publish', () => {
    const known = Object.fromEntries(
      readdirSync(path.join(CONTENT, 'exercises')).map((file) => [
        path.basename(file, '.json'),
        read<RuledExercise>('exercises', file),
      ]),
    );
    const files = readdirSync(path.join(CONTENT, 'programs'));
    expect(files).toHaveLength(10);
    for (const file of files) {
      const program = read<RuledProgram>('programs', file);
      expect([file, violations(program, known)]).toEqual([file, []]);
    }
  });
});
