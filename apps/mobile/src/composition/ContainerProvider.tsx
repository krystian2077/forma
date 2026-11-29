import { createContext, useContext, type ReactNode } from 'react';

import type { Container } from './container';

export const ContainerContext = createContext<Container | null>(null);

interface ContainerProviderProps {
  readonly container: Container;
  readonly children: ReactNode;
}

export const ContainerProvider = ({ container, children }: ContainerProviderProps) => (
  <ContainerContext value={container}>{children}</ContainerContext>
);

export function useContainer(): Container {
  const container = useContext(ContainerContext);
  if (!container) throw new Error('useContainer needs a ContainerProvider above');
  return container;
}
