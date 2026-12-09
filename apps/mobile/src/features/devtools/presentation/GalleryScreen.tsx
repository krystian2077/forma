import { useState } from 'react';

import { ScreenPush, TabBar, type TabBarItem } from '@/ui';
import { View } from 'react-native';

import { ControlsSection } from './ControlsSection';
import { DataSection } from './DataSection';
import { DevPanelSection } from './DevPanelSection';
import { LibrarySection } from './LibrarySection';
import { ListsSection } from './ListsSection';
import { ModulesSection } from './ModulesSection';
import { SurfacesSection } from './SurfacesSection';
import { ThemePicker } from './ThemePicker';
import { TypographySection } from './TypographySection';
import { VoiceTestSection } from './VoiceTestSection';
import { GallerySection } from './GallerySection';

const TABS: readonly TabBarItem[] = [
  { key: 'workout', label: 'Trening', symbol: 'dumbbell.fill' },
  { key: 'plan', label: 'Plan', symbol: 'list.bullet.rectangle' },
  { key: 'history', label: 'Historia', symbol: 'chart.xyaxis.line' },
  { key: 'supplements', label: 'Suplementy', symbol: 'pills.fill' },
];
const FRAME_HEIGHT = 150;

function TabBarPreview() {
  const [active, setActive] = useState('workout');
  const [hasFourth, setHasFourth] = useState(false);
  const items = hasFourth ? TABS : TABS.slice(0, 3);
  return (
    <View style={{ height: FRAME_HEIGHT }}>
      <TabBar
        items={items}
        activeKey={active}
        onSelect={setActive}
        onLongPress={() => setHasFourth((value) => !value)}
      />
    </View>
  );
}

/** Development only: every component in every state, next to the accent and theme switch. */
export function GalleryScreen() {
  return (
    <ScreenPush title="Galeria" backLabel="Wstecz: Trening">
      <ThemePicker />
      <DevPanelSection />
      <VoiceTestSection />
      <ModulesSection />
      <LibrarySection />
      <ControlsSection />
      <SurfacesSection />
      <ListsSection />
      <DataSection />
      <TypographySection />
      <GallerySection title="Pasek zakładek (przytrzymaj: 4. zakładka)">
        <TabBarPreview />
      </GallerySection>
    </ScreenPush>
  );
}
