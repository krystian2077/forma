import { size } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  BackButton,
  Chip,
  CircleButton,
  CloseButton,
  DayChip,
  GlassButton,
  PrimaryButton,
  Segmented,
  SecondaryButton,
  TextButton,
  Toggle,
} from '@/ui';

import { GalleryRow, GallerySection } from './GallerySection';

const DAYS = [
  { label: 'Pn', name: 'poniedziałek', caption: 'Góra' },
  { label: 'Wt', name: 'wtorek', caption: 'Nogi' },
  { label: 'Śr', name: 'środa', caption: 'Góra' },
  { label: 'Czw', name: 'czwartek', caption: 'Nogi' },
];
const FILTERS = ['Polecane', 'Postępy', 'Ciało'];
const UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
];

const noop = () => undefined;

function Buttons() {
  const router = useRouter();
  return (
    <GallerySection title="Przyciski">
      <PrimaryButton label="Rozpocznij trening" symbol="play.fill" />
      <PrimaryButton label="Zapisz serię" height={size.workoutButton} />
      <PrimaryButton label="Nieaktywny" isDisabled />
      <SecondaryButton label="Wybierz gotowy plan" />
      <SecondaryButton label="Nieaktywny" isDisabled />
      <TextButton label="Pusty trening" />
      <TextButton label="Usuń trening" isDestructive />
      <GalleryRow>
        <BackButton accessibilityLabel="Wstecz: przykład" onPress={noop} />
        <CircleButton symbol="chevron.down" accessibilityLabel="Zwiń trening" />
        <CircleButton symbol="ellipsis" accessibilityLabel="Więcej" color="text" />
        <CloseButton accessibilityLabel="Zamknij" onPress={noop} />
        <GlassButton label="Zakończ" />
      </GalleryRow>
      <SecondaryButton label="Otwórz arkusz" onPress={() => router.push('/gallery-sheet')} />
    </GallerySection>
  );
}

function Choices() {
  const [filter, setFilter] = useState(FILTERS[0]);
  const [day, setDay] = useState('Pn');
  const [unit, setUnit] = useState('kg');
  const [isOn, setIsOn] = useState(true);
  const dayChips = (hasCaption: boolean) => (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {DAYS.map(({ label, name, caption }) => (
        <DayChip
          key={label}
          label={label}
          accessibilityLabel={name}
          isSelected={label === day}
          onPress={() => setDay(label)}
          {...(hasCaption ? { caption } : {})}
        />
      ))}
    </View>
  );
  return (
    <GallerySection title="Wybór">
      <GalleryRow>
        {FILTERS.map((label) => (
          <Chip
            key={label}
            label={label}
            isSelected={label === filter}
            onPress={() => setFilter(label)}
          />
        ))}
      </GalleryRow>
      {dayChips(false)}
      {dayChips(true)}
      <Segmented accessibilityLabel="Jednostki" options={UNITS} value={unit} onChange={setUnit} />
      <GalleryRow>
        <Toggle accessibilityLabel="Przełącznik" isOn={isOn} onChange={setIsOn} />
        <Toggle
          accessibilityLabel="Odwrotny przełącznik"
          isOn={!isOn}
          onChange={(next) => setIsOn(!next)}
        />
      </GalleryRow>
    </GallerySection>
  );
}

export const ControlsSection = () => (
  <>
    <Buttons />
    <Choices />
  </>
);
