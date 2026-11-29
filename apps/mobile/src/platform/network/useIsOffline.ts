import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

/** True only when the phone is sure: an unknown state must not flash a warning at the start. */
export function useIsOffline(): boolean {
  const [isOffline, setIsOffline] = useState(false);
  useEffect(
    () => NetInfo.addEventListener(({ isConnected }) => setIsOffline(isConnected === false)),
    [],
  );
  return isOffline;
}
