import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/** VoiceOver does not notice text that appears by itself; live regions work only on Android. */
export function useAnnouncement(text: string | null): void {
  useEffect(() => {
    if (text) AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
}
