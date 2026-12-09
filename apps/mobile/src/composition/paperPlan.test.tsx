import { fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActionSheetIOS } from 'react-native';

import { OwnPlanSheet, PasteScreen } from '@/features/onboarding';
import { setUp } from '@/features/workout/testing/setUpWorkout';
import { planOcr } from '@/platform/ocr/planOcr';
import { imagePicker } from '@/platform/photos/pickPhoto';

import { show } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));
jest.mock('@/platform/ocr/planOcr', () => ({
  planOcr: { isAvailable: jest.fn(() => true), recognize: jest.fn() },
}));
jest.mock('@/platform/photos/pickPhoto', () => ({ imagePicker: { pick: jest.fn() } }));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
const piece = (text: string, x: number, y: number) => ({ text, x, y, height: 0.03 });
const photoRow = () => fireEvent.press(screen.getByRole('button', { name: /^Zdjęcie kartki/ }));
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.mocked(planOcr.isAvailable).mockReturnValue(true);
});

/** Picks the n-th choice of the system menu, as a finger would. */
function chooseInMenu(index: number) {
  jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementation((_options, callback) => callback(index));
}

describe('a photo of a plan on paper', () => {
  it('is read on the phone and handed to Wklej, one row of the table on one line', async () => {
    jest.mocked(imagePicker.pick).mockResolvedValue({ kind: 'picked', uri: 'file:///kartka.jpg' });
    jest
      .mocked(planOcr.recognize)
      .mockResolvedValue([
        piece('3x8', 0.6, 0.2),
        piece('Przysiad', 0.1, 0.2),
        piece('Pn – nogi', 0.1, 0.1),
      ]);
    chooseInMenu(0);
    await show(setUp(), <OwnPlanSheet />);
    await photoRow();
    await settle();
    expect(imagePicker.pick).toHaveBeenCalledWith('camera');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/plan/paste',
      params: { text: 'Pn – nogi\nPrzysiad 3x8', read: 'read' },
    });
  });

  it('says plainly when the camera is off or the photo has no text', async () => {
    jest.mocked(imagePicker.pick).mockResolvedValue({ kind: 'denied' });
    chooseInMenu(0);
    await show(setUp(), <OwnPlanSheet />);
    await photoRow();
    await settle();
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/plan/paste',
      params: { text: '', read: 'denied' },
    });
    jest.mocked(useLocalSearchParams).mockReturnValue({ text: '', read: 'empty' });
    await show(setUp(), <PasteScreen />);
    expect(screen.getByText(/^Nie znalazłem tekstu na zdjęciu/)).toBeTruthy();
  });

  it('does nothing when the menu or the picker is closed', async () => {
    chooseInMenu(2);
    await show(setUp(), <OwnPlanSheet />);
    await photoRow();
    jest.mocked(imagePicker.pick).mockResolvedValue({ kind: 'canceled' });
    chooseInMenu(1);
    await photoRow();
    await settle();
    expect(imagePicker.pick).toHaveBeenCalledWith('library');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('is not offered on a phone that cannot read photos', async () => {
    jest.mocked(planOcr.isAvailable).mockReturnValue(false);
    await show(setUp(), <OwnPlanSheet />);
    expect(screen.queryByRole('button', { name: /^Zdjęcie kartki/ })).toBeNull();
  });
});
