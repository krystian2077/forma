import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import '@/platform/i18n/i18n';

import { AccountProvider, type Enter } from './AccountContext';
import { WelcomeScreen } from './WelcomeScreen';

jest.mock('expo-apple-authentication', () => ({
  AppleAuthenticationButton: 'AppleButton',
  AppleAuthenticationButtonStyle: { WHITE: 0, BLACK: 2 },
  AppleAuthenticationButtonType: { CONTINUE: 1 },
}));

const FOOTNOTE = 'Rejestracja i logowanie to ten sam przycisk. Bez haseł.';

async function setUp(answer: Awaited<ReturnType<Enter>>) {
  const enter = jest.fn(() => Promise.resolve(answer));
  await render(
    <AccountProvider enter={enter}>
      <WelcomeScreen />
    </AccountProvider>,
  );
  const press = () =>
    fireEvent.press(screen.root?.queryAll((node) => node.type === 'AppleButton')[0] as never);
  return { enter, press };
}

describe('the welcome screen', () => {
  it('shows what the app is and nothing about documents that do not exist yet', async () => {
    await setUp(null);
    expect(screen.getByRole('header', { name: 'Forma' })).toBeTruthy();
    expect(screen.getByText('Twój plan w dwie minuty')).toBeTruthy();
    expect(screen.getByText('Puste pola, zero rozpraszaczy')).toBeTruthy();
    expect(screen.getByText('Progres po każdym treningu')).toBeTruthy();
    expect(screen.getByText(FOOTNOTE)).toBeTruthy();
    expect(screen.queryByText(/Regulamin/)).toBeNull();
  });

  it('signs in with one touch', async () => {
    const { enter, press } = await setUp(null);
    await press();
    expect(enter).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Offline', /Brak połączenia/],
    ['Refused', /Nie udało się zalogować/],
    ['ServerFailed', /Nie udało się zalogować/],
    ['AppleFailed', /Nie udało się zalogować/],
  ] as const)('says calmly what happened after %s', async (error, text) => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const { press } = await setUp(error);
    expect(announce).not.toHaveBeenCalled();
    await press();
    expect(announce).toHaveBeenCalledWith(expect.stringMatching(text));
    announce.mockRestore();
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('says nothing after the person cancels', async () => {
    const { press } = await setUp('Cancelled');
    await press();
    expect(screen.getByText(FOOTNOTE)).toBeTruthy();
  });
});
