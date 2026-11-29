import { useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { i18n } from '@/platform/i18n/i18n';
import { HapticsProvider, ThemeProvider } from '@/ui';

import { createContainer } from './container';
import { ContainerProvider } from './ContainerProvider';

export function AppProviders({ children }: { readonly children: ReactNode }) {
  const [container] = useState(createContainer);
  return (
    <GestureHandlerRootView style={StyleSheet.absoluteFill}>
      <I18nextProvider i18n={i18n}>
        <ContainerProvider container={container}>
          <HapticsProvider haptics={container.haptics}>
            <ThemeProvider>{children}</ThemeProvider>
          </HapticsProvider>
        </ContainerProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}
