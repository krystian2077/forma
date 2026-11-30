import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListRow, ListGroup, makeStyles, Sheet, Symbol, Text, Touchable } from '@/ui';

import { PERCENTS } from '../domain/recovery';
import { useChooseRecovery, useRecovery } from './WorkoutContext';

/** MainPowrot: one line in the card of today, and nothing more. */
export function RecoveryLine() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const recovery = useRecovery();
  if (!recovery) return null;
  const { percent } = recovery;
  const text = percent > 0 ? t('hints.lighter', { percent }) : t('hints.sameWeights');
  return (
    <View style={styles.line}>
      <Symbol name="sparkles" size={14} color="accent" />
      <Text variant="footnote" color="textOnCardDim" style={styles.text}>
        {text}
      </Text>
      <Touchable
        accessibilityLabel={`${t('hints.change')}: ${text}`}
        hitSlop={12}
        onPress={() => router.push('/workout/recovery')}
      >
        <Text variant="footnoteStrong" color="accent">
          {t('hints.change')}
        </Text>
      </Touchable>
    </View>
  );
}

export function RecoverySheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const recovery = useRecovery();
  const choose = useChooseRecovery();
  const options = [...new Set([...PERCENTS, recovery?.percent ?? 0])].sort((a, b) => a - b);
  return (
    <Sheet title={t('hints.recovery')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="subhead" color="textSecondary">
        {t('hints.recoveryNote')}
      </Text>
      <ListGroup>
        {options.map((percent) => (
          <ListRow
            key={percent}
            title={percent === 0 ? t('hints.asBefore') : t('hints.by', { percent })}
            value={percent === recovery?.percent ? '✓' : ''}
            isAction
            onPress={() => {
              choose(percent);
              router.back();
            }}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.x8 },
  text: { flex: 1 },
}));
