import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import type { CardDefinition } from '@/core/presentation/CardDefinition';
import { useModules } from '@/composition/modules';
import { useSettings } from '@/features/settings';

import type { LayoutStore } from '../application/LayoutStore';
import type { CardScreen, PlacedCard } from '../domain/layout';

interface Cards {
  readonly layouts: LayoutStore | null;
  readonly catalog: readonly CardDefinition[];
}

const CardsContext = createContext<Cards>({ layouts: null, catalog: [] });

interface CardsProviderProps {
  readonly account: { readonly layouts: LayoutStore } | null;
  readonly catalog: readonly CardDefinition[];
  readonly children: ReactNode;
}

export function CardsProvider({ account, catalog, children }: CardsProviderProps) {
  const layouts = account?.layouts ?? null;
  const cards = useMemo(() => ({ layouts, catalog }), [layouts, catalog]);
  return <CardsContext value={cards}>{children}</CardsContext>;
}

export function useLayouts(): LayoutStore {
  const { layouts } = useContext(CardsContext);
  if (!layouts) throw new Error('Cards need somebody signed in');
  return layouts;
}

/** Every card of a screen whose module exists already. */
export function useCatalog(screen: CardScreen): readonly CardDefinition[] {
  const modules = useModules();
  const released = new Set(modules.available().map(({ id }) => id));
  return useContext(CardsContext).catalog.filter(
    (one) => one.screen === screen && (!one.module || released.has(one.module)),
  );
}

export interface ShownCard {
  readonly placed: PlacedCard;
  readonly definition: CardDefinition;
}

/** The cards of a screen. Of a module that is off there is no trace, but its place is kept. */
export function useCards(screen: CardScreen): readonly ShownCard[] {
  const layouts = useLayouts();
  const modules = useModules();
  const settings = useSettings();
  const catalog = useCatalog(screen);
  const placed = useSyncExternalStore(
    layouts.subscribe,
    useCallback(() => layouts.cards(screen), [layouts, screen]),
  );
  // Modules are switches among the settings.
  useSyncExternalStore(settings.subscribe, () =>
    catalog.map(({ module }) => (module ? Number(modules.isActive(module)) : 1)).join(''),
  );
  return placed.flatMap((one) => {
    const definition = catalog.find(({ type }) => type === one.type);
    const isOn = definition && (!definition.module || modules.isActive(definition.module));
    return isOn ? [{ placed: one, definition }] : [];
  });
}
