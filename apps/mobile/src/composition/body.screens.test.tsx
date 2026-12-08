import { act, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking } from 'react-native';

import {
  AddPhotoSheet,
  BodyScreen,
  CompareScreen,
  MeScreen,
  PhotoScreen,
  RemovePhotoSheet,
} from '@/features/profile';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show, tap } from './testing/showWorkout';

jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
const ON = { 'modules.body': true };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

const choosePose = (pose: string) =>
  act(async () =>
    screen.container.queryAll(({ type }) => type === 'Picker')[0]?.props.onSelectionChange(pose),
  );

describe('Ciało', () => {
  it('is not in Ja while its module is off', async () => {
    await show(setUp(), <MeScreen />);
    expect(screen.queryByText('waga i zdjęcia')).toBeNull();
  });

  it('opens from Ja once its module is on', async () => {
    await show(setUp(), <MeScreen />, ON);
    await tap('Ciało, waga i zdjęcia');
    expect(router.push).toHaveBeenCalledWith('/me/body');
  });

  it('shows the weight with its change over the last weeks', async () => {
    const view = await show(setUp(), <BodyScreen />, ON);
    await act(async () => {
      view.bodyWeight.save('2026-10-05', 62_600);
      view.bodyWeight.save('2026-11-30', 61_400);
    });

    expect(screen.getByText('Waga · 30 listopada')).toBeTruthy();
    expect(screen.getByLabelText('61,4 kg')).toBeTruthy();
    expect(screen.getByText('−1,2 kg w 8 tygodni')).toBeTruthy();
    await tap('Dodaj pomiar wagi');
    expect(router.push).toHaveBeenCalledWith('/me/weight');
  });

  it('says where the photos stay, and counts them', async () => {
    const view = await show(setUp(), <BodyScreen />, ON);
    expect(screen.getByText('Zdjęcia zostają tylko na tym iPhonie')).toBeTruthy();
    expect(screen.queryByText('Porównaj')).toBeNull();

    await act(async () => {
      await view.bodyPhotos.add('library', 'front');
      await view.bodyPhotos.add('library', 'front');
    });

    expect(screen.getByText('2 zdjęcia')).toBeTruthy();
    expect(screen.getAllByLabelText('Zdjęcie z 30 lis, Przód')).toHaveLength(2);
    await tap('Porównaj');
    expect(router.push).toHaveBeenCalledWith('/me/compare');
  });
});

describe('adding a photo', () => {
  it('keeps it in the chosen pose and goes back', async () => {
    const view = await show(setUp(), <AddPhotoSheet />, ON);
    await choosePose('side');

    await tap('Wybierz z biblioteki');

    expect(view.photoPicker.asked).toEqual(['library']);
    expect(view.bodyPhotos.all()).toMatchObject([{ pose: 'side', date: '2026-11-30' }]);
    expect(router.back).toHaveBeenCalled();
  });

  it('stays when the person changed their mind', async () => {
    const view = await show(setUp(), <AddPhotoSheet />, ON);
    view.photoPicker.answer = { kind: 'canceled' };

    await tap('Zrób zdjęcie');

    expect(view.bodyPhotos.all()).toEqual([]);
    expect(router.back).not.toHaveBeenCalled();
  });

  it('shows the way to the camera when it is not allowed', async () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const view = await show(setUp(), <AddPhotoSheet />, ON);
    view.photoPicker.answer = { kind: 'denied' };

    await tap('Zrób zdjęcie');
    await tap('Otwórz Ustawienia');

    expect(screen.getByText(/nie ma dostępu do aparatu/)).toBeTruthy();
    expect(open).toHaveBeenCalled();
  });
});

describe('one photo', () => {
  it('changes its pose and can be removed', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'photo-1' });
    const view = await show(setUp(), <PhotoScreen />, ON);
    await act(async () => view.bodyPhotos.add('camera', 'front'));

    await choosePose('back');
    await tap('Usuń zdjęcie');

    expect(view.bodyPhotos.all()[0]?.pose).toBe('back');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/me/remove-photo',
      params: { id: 'photo-1' },
    });
  });

  it('is removed only after asking', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'photo-1' });
    const view = await show(setUp(), <RemovePhotoSheet />, ON);
    await act(async () => view.bodyPhotos.add('camera', 'front'));

    await tap('Zostaw');
    expect(view.bodyPhotos.all()).toHaveLength(1);
    await tap('Usuń zdjęcie');

    expect(view.bodyPhotos.all()).toEqual([]);
    expect(router.dismissTo).toHaveBeenCalledWith('/me/body');
  });
});

describe('comparing', () => {
  it('puts the first and the latest photo of a pose side by side', async () => {
    const view = await show(setUp(), <CompareScreen />, ON);
    expect(screen.getByText('Dodaj drugie zdjęcie w tej pozie, żeby porównać.')).toBeTruthy();

    await act(async () => {
      await view.bodyPhotos.add('camera', 'front');
      await view.bodyPhotos.add('camera', 'front');
      await view.bodyPhotos.add('camera', 'front');
    });

    const steps = (name: string) => screen.queryAllByRole('button', { name });
    expect(screen.getByText('0 dni między zdjęciami')).toBeTruthy();
    expect([steps('Wcześniejsze').length, steps('Późniejsze').length]).toEqual([1, 1]);

    await tap('Późniejsze');

    expect([steps('Wcześniejsze').length, steps('Późniejsze').length]).toEqual([2, 1]);
  });
});
