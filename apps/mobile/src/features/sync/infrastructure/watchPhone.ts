import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';

/** The moments worth trying: the app is in front again, or the connection is back. */
export function watchPhone(onOpportunity: () => void): () => void {
  let wasOnline = true;
  const stopNetwork = NetInfo.addEventListener(({ isConnected }) => {
    const isOnline = isConnected !== false;
    if (isOnline && !wasOnline) onOpportunity();
    wasOnline = isOnline;
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') onOpportunity();
  });
  return () => {
    stopNetwork();
    appState.remove();
  };
}
