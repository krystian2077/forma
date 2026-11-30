import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { OwnExerciseScreen } from '@/features/library';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { LibraryRoute } from './LibraryRoute';
import { show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));
jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn() };
const params = (value: Record<string, string>) =>
  jest.mocked(useLocalSearchParams).mockReturnValue(value);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  params({});
});

const world = () => setUp([{ key: 'pulldown', sets: 1 }]);
const planned = () => setUp([{ key: 'squat', sets: 1 }]);
const SQUAT = 'Przysiad ze sztangą, Przysiad · wyciąg';
const search = (text: string) =>
  fireEvent.changeText(screen.getByLabelText('Szukaj: nazwa, mięsień, sprzęt'), text);

describe('the library', () => {
  it('leads to an exercise and to adding it', async () => {
    await show(world(), <LibraryRoute />);
    await tap(SQUAT);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/exercise/[id]',
      params: { id: 'squat', add: '1' },
    });
    await tap('Dodaj: Przysiad ze sztangą');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/plan/add',
      params: { exercise: 'squat' },
    });
  });

  it('says what is in the plan already', async () => {
    await show(planned(), <LibraryRoute />);
    expect(screen.getByLabelText(`${SQUAT}, w planie`)).toBeTruthy();
    expect(screen.queryByLabelText('Dodaj: Przysiad ze sztangą')).toBeNull();
  });

  it('chooses for the day that is being edited', async () => {
    params({ mode: 'choose' });
    const { plan } = await show(world(), <LibraryRoute />);
    await act(async () => void plan.editor.open('day'));
    await tap('Dodaj: Przysiad ze sztangą');
    expect(plan.editor.view()?.items.map(({ exerciseId }) => exerciseId)).toEqual([
      'pulldown',
      'squat',
    ]);
    expect(screen.getByLabelText(`${SQUAT}, w treningu`)).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('replaces an exercise of that day and goes back', async () => {
    params({ mode: 'replace', item: 'day-0' });
    const { plan } = await show(world(), <LibraryRoute />);
    await act(async () => void plan.editor.open('day'));
    await tap(SQUAT);
    expect(plan.editor.item('day-0')?.exerciseId).toBe('squat');
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('where one is replaced, touching it is all there is', async () => {
    params({ mode: 'replace', item: 'day-0' });
    await show(planned(), <LibraryRoute />);
    expect(screen.getByLabelText(SQUAT)).toBeTruthy();
    expect(screen.queryByLabelText('Dodaj: Przysiad ze sztangą')).toBeNull();
  });

  it('shows one part of the body, and orders by the alphabet', async () => {
    await show(world(), <LibraryRoute />);
    await tap('Klatka');
    expect(screen.queryByLabelText(SQUAT)).toBeNull();
    await tap('Nogi');
    expect(screen.getByLabelText(SQUAT)).toBeTruthy();
    await tap('Popularne');
    expect(screen.getByRole('button', { name: 'A–Z' })).toBeTruthy();
  });

  it('finds by name, and offers to make what it does not know', async () => {
    await show(world(), <LibraryRoute />);
    await search('przysiad');
    expect(screen.getByText('Znalezione')).toBeTruthy();
    expect(screen.queryByText('Nie ma tego w bazie')).toBeNull();
    await search('wyciskanie kuli');
    expect(screen.getByText('Nie ma tego w bazie')).toBeTruthy();
    await tap('Dodaj „Wyciskanie kuli”');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/library/own',
      params: { name: 'Wyciskanie kuli' },
    });
    await tap('Wyczyść');
    expect(screen.getByLabelText(SQUAT)).toBeTruthy();
  });

  it('close matches are still shown, as close ones', async () => {
    await show(world(), <LibraryRoute />);
    await search('przysiat ze sztangom');
    expect(screen.getByText('Najbliższe w bazie')).toBeTruthy();
    expect(screen.getByLabelText(SQUAT)).toBeTruthy();
  });
});

describe('an exercise of one’s own', () => {
  const open = async (name = '') => {
    const calls = { onCancel: jest.fn(), onSave: jest.fn(), onUse: jest.fn() };
    await show(world(), <OwnExerciseScreen name={name} {...calls} />);
    return calls;
  };

  it('needs a name and a muscle', async () => {
    const { onSave } = await open();
    const save = () => screen.getByRole('button', { name: 'Zapisz' });
    expect(save()).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Nazwa'), 'Hip thrust');
    expect(save()).toBeDisabled();
    await tap('Pośladki, bez udziału');
    await tap('Dwugłowe, bez udziału');
    await tap('Dwugłowe, główny');
    await tap('Maszyna');
    await tap('Sztanga');
    await tap('Zapisz');
    expect(onSave).toHaveBeenCalledWith({
      name: 'Hip thrust',
      equipment: 'barbell',
      main: ['glutes'],
      helping: ['hamstrings'],
      isUnilateral: false,
      setType: 'weight_reps',
    });
  });

  it('suggests what is in the library already', async () => {
    const { onUse, onCancel } = await open('przysiad');
    await tap('Podobne w bazie: Przysiad ze sztangą, użyj');
    expect(onUse).toHaveBeenCalledWith(expect.objectContaining({ id: 'squat' }));
    await tap('Anuluj');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
