import { assertNever } from './assertNever';
import { createId, type Id } from './Id';
import { err, ok, type Result } from './Result';

describe('Result', () => {
  it('carries a value on success', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
  });

  it('carries an error on failure', () => {
    expect(err('Broken')).toEqual({ ok: false, error: 'Broken' });
  });

  it('narrows by the ok flag', () => {
    const describeResult = (result: Result<number, 'Broken'>) =>
      result.ok ? result.value + 1 : result.error;
    expect([describeResult(ok(2)), describeResult(err('Broken'))]).toEqual([3, 'Broken']);
  });
});

describe('Id', () => {
  it('keeps the raw value', () => {
    const id: Id<'Session'> = createId<'Session'>('abc');
    expect(id).toBe('abc');
  });

  it('is not interchangeable between entities', () => {
    const session = createId<'Session'>('abc');
    // @ts-expect-error a session id must not be accepted where an exercise id is needed
    const exercise: Id<'Exercise'> = session;
    expect(exercise).toBe('abc');
  });

  it('rejects an empty identifier as a programmer error', () => {
    expect(() => createId<'Session'>(' ')).toThrow('Identifier must not be empty');
  });
});

describe('assertNever', () => {
  it('reports the unhandled variant', () => {
    expect(() => assertNever('cardio' as never)).toThrow('Unhandled variant: "cardio"');
  });
});
