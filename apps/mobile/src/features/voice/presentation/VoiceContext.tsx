import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { VoiceEntry, VoiceState } from '../application/VoiceEntry';

const VoiceContext = createContext<VoiceEntry | null>(null);

export const VoiceProvider = ({ voice, children }: { voice: VoiceEntry; children: ReactNode }) => (
  <VoiceContext value={voice}>{children}</VoiceContext>
);

export function useVoiceEntry(): VoiceEntry {
  const voice = useContext(VoiceContext);
  if (!voice) throw new Error('useVoiceEntry needs a VoiceProvider above');
  return voice;
}

export function useVoiceState(): VoiceState {
  const voice = useVoiceEntry();
  return useSyncExternalStore(voice.subscribe, voice.state);
}
