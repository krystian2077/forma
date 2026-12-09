import { getLocales } from 'expo-localization';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { I18nextProvider } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AccountProvider } from '@/features/account';
import { CardsProvider } from '@/features/cards';
import { HistoryProvider } from '@/features/history';
import { LibraryProvider } from '@/features/library';
import { PlanProvider } from '@/features/plan';
import { PlanSharingProvider } from '@/features/planSharing';
import { RecipeProvider } from '@/features/recipes';
import { SupplementProvider } from '@/features/supplements';
import { ProposalProvider } from '@/features/proposals';
import { PersonProvider } from '@/features/profile';
import { ReminderProvider } from '@/features/reminders';
import { languageFor, SettingsProvider } from '@/features/settings';
import { CorrectionProvider, WorkoutProvider } from '@/features/workout';
import { VoiceProvider } from '@/features/voice';
import { Modules } from '@/modules/contract/Modules';
import { MANIFESTS, RELEASED_STAGES } from '@/modules/registry';
import { i18n } from '@/platform/i18n/i18n';
import { HapticsProvider } from '@/ui';

import type { Stage } from './Arrival';
import type { AccountScope } from './AccountScope';
import { AccountScopeProvider } from './AccountScopeContext';
import { Appearance } from './Appearance';
import { CARDS } from './cards/catalog';
import { ContainerProvider } from './ContainerProvider';
import { createApp } from './createApp';
import { ModulesProvider } from './modules';
import { NativeSurfaces } from './NativeSurfaces';

const noProfile = () => () => undefined;

function useLanguage(scope: AccountScope | null): void {
  const locale = useSyncExternalStore(
    scope?.profile.subscribe ?? noProfile,
    () => scope?.profile.locale() ?? null,
  );
  const language = languageFor(
    locale,
    getLocales().map(({ languageCode }) => languageCode),
  );
  // A layout effect, because a plain one would paint a frame in the previous language.
  useLayoutEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
  }, [language]);
}

const useStage = (scope: AccountScope | null): Stage | 'signedOut' =>
  useSyncExternalStore(
    scope?.arrival.subscribe ?? noProfile,
    () => scope?.arrival.current() ?? 'signedOut',
  );

interface AppProvidersProps {
  readonly children: (stage: Stage | 'signedOut') => ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const [app] = useState(createApp);
  const scope = useSyncExternalStore(app.active.subscribe, app.active.current);
  const settings = scope?.settings ?? app.anonymousSettings;
  const modules = useMemo(
    () => new Modules({ manifests: MANIFESTS, released: RELEASED_STAGES, flags: settings }),
    [settings],
  );
  useLanguage(scope);
  const stage = useStage(scope);

  // Effects run after the first frame was committed.
  useEffect(() => app.startBackground(), [app]);

  return (
    <GestureHandlerRootView style={StyleSheet.absoluteFill}>
      <I18nextProvider i18n={i18n}>
        <ContainerProvider container={app.container}>
          <SettingsProvider store={settings}>
            <ModulesProvider modules={modules}>
              <HapticsProvider haptics={app.container.haptics}>
                <VoiceProvider voice={app.voice}>
                  <AccountProvider enter={app.enter}>
                    <AccountScopeProvider active={app.active} scope={scope}>
                      <LibraryProvider library={scope}>
                        <HistoryProvider history={scope?.history ?? null}>
                          <WorkoutProvider services={scope}>
                            <CorrectionProvider store={scope?.correction ?? null}>
                              <PlanProvider services={scope?.plan ?? null}>
                                <ReminderProvider account={scope}>
                                  <ProposalProvider account={scope}>
                                    <SupplementProvider account={scope}>
                                      <RecipeProvider account={scope}>
                                        <PersonProvider person={scope}>
                                          <CardsProvider account={scope} catalog={CARDS}>
                                            {scope ? <NativeSurfaces /> : null}
                                            <PlanSharingProvider account={scope}>
                                              <Appearance>{children(stage)}</Appearance>
                                            </PlanSharingProvider>
                                          </CardsProvider>
                                        </PersonProvider>
                                      </RecipeProvider>
                                    </SupplementProvider>
                                  </ProposalProvider>
                                </ReminderProvider>
                              </PlanProvider>
                            </CorrectionProvider>
                          </WorkoutProvider>
                        </HistoryProvider>
                      </LibraryProvider>
                    </AccountScopeProvider>
                  </AccountProvider>
                </VoiceProvider>
              </HapticsProvider>
            </ModulesProvider>
          </SettingsProvider>
        </ContainerProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}
