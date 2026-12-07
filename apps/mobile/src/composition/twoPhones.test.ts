import {
  begin,
  end,
  EXERCISE,
  exerciseRow,
  saveSet,
  SESSION,
  sessionOnServer,
  sessionRow,
  statusOn,
  twoPhones,
  value,
} from './testing/twoPhones';
import { Weight } from '@/core/domain/Weight';

describe('a workout on two phones', () => {
  it('stays ended when the other phone saves a set afterwards', async () => {
    const { server, phone, tablet, at } = twoPhones();
    begin(phone);
    saveSet(phone, 'a', [0, 60]);
    await phone.sync();
    await tablet.sync();

    at(2_000);
    end(tablet, 2_000);
    await tablet.sync();
    at(3_000);
    saveSet(phone, 'b', [1, 60]);
    await phone.sync();
    await tablet.sync();

    expect(sessionOnServer(server)).toMatchObject({ status: 'finished', ended_at: 2_000 });
    expect(statusOn(phone)).toBe('finished');
    expect(statusOn(tablet)).toBe('finished');
  });

  it('does not send the workout again for every set', async () => {
    const { phone } = twoPhones();
    begin(phone);
    await phone.sync();

    saveSet(phone, 'a', [0, 60]);

    expect(phone.entries().map(({ table }) => table)).toEqual(['sets']);
  });

  it('keeps an end made offline when a newer row of the running workout arrives', async () => {
    const { server, phone, tablet, at } = twoPhones();
    begin(phone);
    await phone.sync();
    await tablet.sync();

    at(2_000);
    tablet.connection.error = 'Offline';
    end(tablet, 2_000);
    await tablet.sync();
    at(3_000);
    phone.local.save('sessions', SESSION, { ...sessionRow(phone), note: 'nowsza' });
    await phone.sync();

    tablet.connection.error = null;
    await tablet.sync();
    await phone.sync();

    expect(statusOn(tablet)).toBe('finished');
    expect(sessionOnServer(server)).toMatchObject({ status: 'finished', note: 'nowsza' });
    expect(statusOn(phone)).toBe('finished');
  });

  it('counts the sets that came from the other phone in the totals', async () => {
    const { phone, tablet } = twoPhones();
    begin(phone);
    saveSet(phone, 'a', [0, 60]);
    await phone.sync();
    await tablet.sync();

    saveSet(tablet, 'b', [1, 80]);
    await tablet.sync();
    await phone.sync();

    const expected = { sets: 2, volume: value(Weight.fromGrams(1_400_000)) };
    expect(phone.sessions.find(SESSION)).toMatchObject(expected);
    expect(tablet.sessions.find(SESSION)).toMatchObject(expected);
  });

  it('sends a set again once the workout it belongs to reached the server', async () => {
    const { server, phone } = twoPhones();
    begin(phone);
    saveSet(phone, 'a', [0, 60]);
    server.refusedIds.add(EXERCISE);
    await phone.sync();
    expect(phone.entries()).toMatchObject([
      { id: EXERCISE, parked: 'invalid_payload' },
      { id: 'a', parked: 'missing_parent' },
    ]);
    // Only the refused exercise is stuck: the set waits for it.
    expect(phone.store.stuck()).toBe(1);

    server.refusedIds.clear();
    phone.local.save('session_exercises', EXERCISE, exerciseRow(0));
    await phone.sync();

    expect(phone.entries()).toEqual([]);
    expect(server.content()).toHaveProperty('sets/a');
  });

  it('gives up on a set that is refused again and again, after a few tries', () => {
    const { phone } = twoPhones();
    begin(phone);
    saveSet(phone, 'a', [0, 60]);
    const setEntry = () => phone.entries().find(({ id }) => id === 'a');
    for (let i = 1; i <= 7; i += 1) {
      const child = setEntry();
      if (child && child.parked === null) {
        phone.store.settle([{ seq: child.seq, kind: 'park', reason: 'missing_parent' }]);
      }
      phone.local.save('session_exercises', EXERCISE, exerciseRow(i));
      const parent = phone.entries().find(({ id }) => id === EXERCISE);
      phone.store.settle(parent ? [{ seq: parent.seq, kind: 'drop' }] : []);
    }
    expect(setEntry()).toMatchObject({ parked: 'missing_parent', attempts: 5 });
    expect(phone.store.stuck()).toBe(1);
  });
});
