import { useCallback, useEffect, useRef, useState } from 'react';

import type { Result } from '@/core/domain/Result';
import { useIsOffline } from '@/platform/network/useIsOffline';

export type Asked<T, E extends string> =
  | { readonly kind: 'asking' }
  | { readonly kind: 'answered'; readonly value: T }
  | { readonly kind: 'failed'; readonly error: E };

/**
 * One question to the server, asked again by itself when the connection comes back.
 * An answer that arrives after the screen closed is dropped.
 */
export function useAsked<T, E extends string>(
  ask: () => Promise<Result<T, E | 'Offline'>>,
): { readonly state: Asked<T, E | 'Offline'>; readonly retry: () => void } {
  const [state, setState] = useState<Asked<T, E | 'Offline'>>({ kind: 'asking' });
  const asking = useRef(0);
  const isOffline = useIsOffline();

  // The state changes only when the answer comes, so asking can start from an effect.
  const run = useCallback(() => {
    const turn = (asking.current += 1);
    void ask().then((answer) => {
      if (turn !== asking.current) return;
      setState(
        answer.ok
          ? { kind: 'answered', value: answer.value }
          : { kind: 'failed', error: answer.error },
      );
    });
  }, [ask]);

  const retry = useCallback(() => {
    setState({ kind: 'asking' });
    run();
  }, [run]);

  useEffect(() => {
    run();
    return () => void (asking.current += 1);
  }, [run]);

  // Only when the phone comes back online: a server that is down must not be asked in a loop.
  const isWaitingForNetwork = state.kind === 'failed' && state.error === 'Offline';
  const wasOffline = useRef(isOffline);
  useEffect(() => {
    const isBack = wasOffline.current && !isOffline;
    wasOffline.current = isOffline;
    if (isBack && isWaitingForNetwork) retry();
  }, [isOffline, isWaitingForNetwork, retry]);

  return { state, retry };
}
