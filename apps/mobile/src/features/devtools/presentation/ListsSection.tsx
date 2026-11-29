import { settingsIconColors } from '@forma/design';
import { useState } from 'react';
import { View } from 'react-native';

import {
  IconSquare,
  ListGroup,
  ListRow,
  Segmented,
  SettingsSectionLabel,
  Toggle,
  type SymbolName,
} from '@/ui';

import { GallerySection } from './GallerySection';

const UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
];
const UNIT_WIDTH = 96;

const icon = (symbol: SymbolName, name: keyof typeof settingsIconColors) => (
  <IconSquare symbol={symbol} color={settingsIconColors[name]} />
);

export function ListsSection() {
  const [isOn, setIsOn] = useState(true);
  const [unit, setUnit] = useState('kg');
  return (
    <GallerySection title="Lista ustawień">
      <View style={{ gap: 8 }}>
        <SettingsSectionLabel title="Najczęściej zmieniane" />
        <ListGroup>
          <ListRow
            title="Ekran nie gaśnie"
            icon={icon('iphone', 'keepAwake')}
            control={
              <Toggle accessibilityLabel="Ekran nie gaśnie" isOn={isOn} onChange={setIsOn} />
            }
          />
          <ListRow
            title="Domyślna przerwa"
            icon={icon('timer', 'rest')}
            value="6:00"
            onPress={() => undefined}
          />
          <ListRow
            title="Jednostki"
            icon={icon('ruler.fill', 'units')}
            control={
              <Segmented
                accessibilityLabel="Jednostki"
                options={UNITS}
                value={unit}
                onChange={setUnit}
                width={UNIT_WIDTH}
              />
            }
          />
        </ListGroup>
        <SettingsSectionLabel title="Wszystko" />
        <ListGroup>
          <ListRow
            title="Trening"
            subtitle="start, serie, rozgrzewka, przerwy"
            icon={icon('play.fill', 'start')}
            onPress={() => undefined}
          />
          <ListRow
            title="Moduły"
            subtitle="5 z 19 włączonych"
            icon={icon('square.grid.2x2.fill', 'modules')}
            onPress={() => undefined}
          />
        </ListGroup>
      </View>
    </GallerySection>
  );
}
