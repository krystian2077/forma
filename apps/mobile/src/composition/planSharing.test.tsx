import { act, screen } from '@testing-library/react-native';
import { setStringAsync } from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type * as React from 'react';
import { Share } from 'react-native';

import { err, ok } from '@/core/domain/Result';
import { PlanScreen } from '@/features/plan';
import { ReceivedPlanScreen, ShareSheet } from '@/features/planSharing';
import { FakeSharingGateway } from '@/features/planSharing/testing/fakeSharingGateway';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() };
const ON = { 'modules.planSharing': true };
const ITEMS = [{ key: 'pulldown', shortName: 'Ściąganie', sets: 3 }];

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
});

const qr = () => screen.queryByRole('image', { name: /Kod QR z linkiem do planu/ });

describe('with the module off', () => {
  it('the plan has no trace of sharing, and the sheet shows nothing', async () => {
    const shown = await show(setUp(ITEMS), <PlanScreen />);
    expect(screen.queryByText('Udostępnij plan')).toBeNull();
    await act(async () => shown.unmount());

    const sheet = await show(setUp(ITEMS), <ShareSheet />);
    expect(qr()).toBeNull();
    expect(screen.queryByText('Kopiuj link')).toBeNull();
    expect(sheet.sharingServer.shared.size).toBe(0);
  });
});

describe('sending a plan', () => {
  it('starts from the plan, once the module is on', async () => {
    const shown = await show(setUp(ITEMS), <PlanScreen />);
    await act(async () => shown.modules.setOn('planSharing', true));
    await tap('Udostępnij plan, Link i kod QR, bez historii');
    expect(router.push).toHaveBeenCalledWith('/plan/share');
    await act(async () => shown.modules.setOn('planSharing', false));
    expect(screen.queryByText('Udostępnij plan')).toBeNull();
  });

  it('shows the plan and its code, and copies or sends the link', async () => {
    const { sharingServer } = await show(setUp(ITEMS), <ShareSheet />, ON);
    expect(screen.getByText('Plan · 2 dni')).toBeTruthy();
    expect(screen.getByText('Góra ×2')).toBeTruthy();
    expect(qr()).toBeTruthy();
    const [token] = [...sharingServer.shared.keys()];
    const url = `https://forma.example/p/${token}`;

    await tap('Kopiuj link');
    expect(setStringAsync).toHaveBeenCalledWith(url);
    expect(screen.getByRole('button', { name: 'Skopiowano' })).toBeTruthy();

    await tap('Wyślij');
    expect(Share.share).toHaveBeenCalledWith({
      message: 'Mój plan treningowy w Formie: Plan',
      url,
    });
  });

  it('without a connection says when the link will come, and offers nothing to copy', async () => {
    const offline = jest.spyOn(FakeSharingGateway.prototype, 'share');
    offline.mockResolvedValue(err('Offline'));
    await show(setUp(ITEMS), <ShareSheet />, ON);
    expect(screen.getByText('Link powstanie, gdy wróci internet.')).toBeTruthy();
    expect(qr()).toBeNull();
    expect(screen.getByRole('button', { name: 'Kopiuj link' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Wyślij' })).toBeDisabled();
    offline.mockRestore();
  });
});

describe('receiving a plan', () => {
  /** What the sender's phone sent, waiting on the server of the recipient's. */
  async function shared() {
    const { sharing, unmount } = await show(setUp(ITEMS), <ShareSheet />, ON);
    const snapshot = sharing.snapshot();
    if (!snapshot) throw new Error('nothing to share');
    await act(async () => unmount());
    const open = jest.spyOn(FakeSharingGateway.prototype, 'open');
    open.mockResolvedValue(ok({ snapshot, expiresAt: 0 }));
    return { token: 'abcdefghijklmnopqrstuv', open };
  }

  it('shows what is in it and keeps a copy in the archive', async () => {
    const { token, open } = await shared();
    jest.mocked(useLocalSearchParams).mockReturnValue({ token });
    const { plan } = await show(setUp([]), <ReceivedPlanScreen />);
    expect(screen.getByText('Plan · 2 dni')).toBeTruthy();
    expect(screen.getByText('Przysiad ze sztangą')).toBeTruthy();
    expect(screen.getByText('3 × 8–12')).toBeTruthy();

    await tap('Dodaj kopię');
    expect(plan.store.archived()).toMatchObject([{ name: 'Plan', days: 1 }]);
    expect(screen.getByText('Kopia jest w archiwum')).toBeTruthy();
    await tap('Pokaż archiwum');
    expect(router.push).toHaveBeenCalledWith('/plan/archive');
    expect(open).toHaveBeenCalledWith(token);
    open.mockRestore();
  });

  it('says that a link that expired or was turned off no longer works', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ token: 'abcdefghijklmnopqrstuv' });
    await show(setUp([]), <ReceivedPlanScreen />);
    expect(screen.getByText('Ten link już nie działa')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Spróbuj ponownie' })).toBeNull();
  });
});
