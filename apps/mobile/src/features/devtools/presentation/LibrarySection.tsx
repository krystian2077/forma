import { radius, spacing } from '@forma/design';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { MUSCLES } from '@/core/domain/Muscle';
import { useExerciseSearch, type Exercise } from '@/features/library';
import { BodyMap, Chip, ExerciseThumb, Text, useTheme } from '@/ui';

import { GallerySection } from './GallerySection';

const WIDTHS = [120, 70, 40];
const SHOWN = 8;
const HELPING: readonly string[] = [];

function Maps() {
  const [muscle, setMuscle] = useState<string>('lats');
  const [main, setMain] = useState<readonly string[]>(['lats']);
  const choose = (next: string) => {
    setMuscle(next);
    setMain([next]);
  };
  return (
    <View style={{ gap: spacing.x14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: spacing.x8 }}>
          {MUSCLES.map((name) => (
            <Chip
              key={name}
              label={name}
              isSelected={name === muscle}
              onPress={() => choose(name)}
            />
          ))}
        </View>
      </ScrollView>
      {WIDTHS.map((width) => (
        <BodyMap key={width} width={width} main={main} helping={HELPING} />
      ))}
    </View>
  );
}

interface Timed {
  readonly found: readonly Exercise[];
  readonly took: number;
}

function timedFind(search: ReturnType<typeof useExerciseSearch>, text: string): Timed {
  const started = performance.now();
  const found = search.find(text);
  return { found, took: performance.now() - started };
}

function Search() {
  const { colors } = useTheme();
  const search = useExerciseSearch();
  const [text, setText] = useState('');
  const { found, took } = useMemo(() => timedFind(search, text), [search, text]);
  return (
    <View style={{ gap: spacing.x10 }}>
      <TextInput
        accessibilityLabel="Szukaj ćwiczenia"
        placeholder="Szukaj, np. latpuldown"
        placeholderTextColor={colors.textTertiary}
        autoCorrect={false}
        value={text}
        onChangeText={setText}
        style={{
          color: colors.text,
          backgroundColor: colors.fill1,
          borderRadius: radius.search,
          padding: spacing.x12,
        }}
      />
      <Text variant="footnote" color="textSecondary">
        {`${found.length} wyników · ${took.toFixed(1)} ms`}
      </Text>
      {found.slice(0, SHOWN).map((exercise) => (
        <View
          key={exercise.id}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x12 }}
        >
          <ExerciseThumb main={exercise.primaryMuscles} helping={exercise.secondaryMuscles} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyRowStrong">{exercise.namePl}</Text>
            <Text variant="footnote" color="textSecondary">
              {exercise.equipmentDetail ?? exercise.equipment}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export const LibrarySection = () => (
  <>
    <GallerySection title="Mapa mięśni">
      <Maps />
    </GallerySection>
    <GallerySection title="Ćwiczenia">
      <Search />
    </GallerySection>
  </>
);
