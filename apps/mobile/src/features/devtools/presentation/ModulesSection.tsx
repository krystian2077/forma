import { useModule, useModules } from '@/composition/modules';
import type { ModuleId } from '@/core/domain/ModuleId';
import { Text, Toggle } from '@/ui';

import { GalleryRow, GallerySection } from './GallerySection';

function ModuleSwitch({ id }: { readonly id: ModuleId }) {
  const { isEnabled, setEnabled } = useModule(id);
  return (
    <GalleryRow>
      <Toggle isOn={isEnabled} onChange={setEnabled} accessibilityLabel={id} />
      <Text variant="body">{id}</Text>
    </GalleryRow>
  );
}

/** Until the screen of modules exists (Session 8). */
export const ModulesSection = () => (
  <GallerySection title="Moduły">
    {useModules()
      .available()
      .map(({ id }) => (
        <ModuleSwitch key={id} id={id} />
      ))}
  </GallerySection>
);
