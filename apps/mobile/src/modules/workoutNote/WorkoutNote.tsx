import { radius, spacing } from '@forma/design';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useHistory, useSummary } from '@/features/history';
import { Card, makeStyles, Text, useTheme } from '@/ui';

const LONGEST = 500;

/** Kept when one stops writing: there is nothing to save by hand. */
function NoteField({ id }: { readonly id: string }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const { repository } = useHistory();
  const [text, setText] = useState(() => repository.noteOf(id));
  return (
    <View style={styles.section}>
      <Card cornerRadius={radius.card} style={styles.card}>
        <Text variant="captionStrong" color="textTertiary" isUppercase>
          {t('note.title')}
        </Text>
        <TextInput
          accessibilityLabel={t('note.title')}
          multiline
          scrollEnabled={false}
          submitBehavior="blurAndSubmit"
          returnKeyType="done"
          keyboardAppearance={scheme}
          maxLength={LONGEST}
          placeholder={t('note.placeholder')}
          placeholderTextColor={colors.textTertiary}
          value={text}
          onChangeText={setText}
          onBlur={() => repository.keepNote(id, text)}
          style={styles.input}
        />
      </Card>
    </View>
  );
}

export function SummaryNote() {
  const { workout } = useSummary();
  return <NoteField key={workout.id} id={workout.id} />;
}

export function DetailsNote() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  return <NoteField key={id} id={id} />;
}

const useStyles = makeStyles(({ colors }) => ({
  section: { marginTop: spacing.x12 },
  card: { padding: spacing.x16, gap: spacing.x8 },
  input: { color: colors.text, fontSize: 16, padding: 0, minHeight: 24 },
}));
