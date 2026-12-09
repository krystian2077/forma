import {
  createFakePhotoFiles,
  createFakePicker,
  createMemoryPhotoRepository,
} from '../testing/fakePhotos';
import { BodyPhotoStore } from './BodyPhotoStore';

function setUp() {
  const files = createFakePhotoFiles();
  const picker = createFakePicker();
  const repository = createMemoryPhotoRepository();
  let count = 0;
  let today = '2026-11-30';
  const store = new BodyPhotoStore({
    repository,
    files,
    picker,
    ids: { next: () => `id-${(count += 1)}` },
    today: () => today,
  });
  return { store, files, picker, repository, setToday: (day: string) => (today = day) };
}

describe('photos of the body', () => {
  it('are kept as files of the app, under the day they were taken', async () => {
    const { store, files, picker } = setUp();

    expect(await store.add('camera', 'side')).toBe('added');

    expect(picker.asked).toEqual(['camera']);
    expect(store.all()).toEqual([
      { id: 'id-1', date: '2026-11-30', uri: 'file:///photos/id-1.jpg', pose: 'side' },
    ]);
    expect([...files.kept]).toEqual(['id-1.jpg']);
  });

  it('remember only the name of the file: the folder of the app moves with every update', async () => {
    const { store, files, repository } = setUp();
    await store.add('camera', 'front');
    files.moveTo('file:///new-container/photos/');

    expect(repository.all()[0]?.file).toBe('id-1.jpg');
    expect(store.all()[0]?.uri).toBe('file:///new-container/photos/id-1.jpg');
  });

  it('are listed the oldest first', async () => {
    const { store, setToday } = setUp();
    await store.add('library', 'front');
    setToday('2026-11-02');
    await store.add('library', 'front');

    expect(store.all().map(({ date }) => date)).toEqual(['2026-11-02', '2026-11-30']);
  });

  it.each([
    [{ kind: 'canceled' } as const, 'canceled'],
    [{ kind: 'denied' } as const, 'denied'],
  ])('change nothing when the person did not give one', async (answer, outcome) => {
    const { store, files, picker } = setUp();
    picker.answer = answer;

    expect(await store.add('camera', 'front')).toBe(outcome);
    expect(store.all()).toEqual([]);
    expect(files.kept.size).toBe(0);
  });

  it('are not listed when the file could not be kept', async () => {
    const { store, files } = setUp();
    files.failing = true;

    expect(await store.add('library', 'front')).toBe('failed');
    expect(store.all()).toEqual([]);
  });

  it('tell who listens about every change', async () => {
    const { store } = setUp();
    const heard = jest.fn();
    const stop = store.subscribe(heard);
    await store.add('camera', 'front');
    const [photo] = store.all();
    store.setPose(photo?.id ?? '', 'back');
    store.remove(photo?.id ?? '');
    stop();
    await store.add('camera', 'front');

    expect(heard).toHaveBeenCalledTimes(3);
  });

  it('change their pose', async () => {
    const { store } = setUp();
    await store.add('camera', 'front');

    store.setPose('id-1', 'back');

    expect(store.all()[0]?.pose).toBe('back');
  });

  it('take their file with them when removed', async () => {
    const { store, files } = setUp();
    await store.add('camera', 'front');

    store.remove('id-1');
    store.remove('unknown');

    expect(store.all()).toEqual([]);
    expect(files.kept.size).toBe(0);
  });

  it('are all gone from the phone with the account', async () => {
    const { store, files } = setUp();
    await store.add('camera', 'front');

    store.erase();

    expect(files.kept.size).toBe(0);
  });

  it('give the same list until something changes', async () => {
    const { store } = setUp();
    const first = store.all();

    expect(store.all()).toBe(first);
    await store.add('camera', 'front');
    expect(store.all()).not.toBe(first);
  });
});
