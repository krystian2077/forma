import { layout, radius, spacing } from '@forma/design';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { insightsOf, loadOf, musclesOf, PartBars, type Insight } from '@/features/library';
import {
  Appear,
  BodyMap,
  Card,
  ListGroup,
  makeStyles,
  ScreenPush,
  SectionHeader,
  Segmented,
  Symbol,
  Text,
} from '@/ui';

import { useBalance, type Source } from './useBalance';

const MAP = 84;

function useInsightText() {
  const { t } = useTranslation();
  return (insight: Insight): { readonly title: string; readonly detail: string } => {
    if ('part' in insight) {
      const part = t(`library.part.${insight.part}`);
      return {
        title: t(`balance.insight.${insight.kind}.title`, { part }),
        detail: t(`balance.insight.${insight.kind}.detail`, { count: insight.sets }),
      };
    }
    const { push, pull } = insight;
    return {
      title: t(`balance.insight.${insight.kind}.title`),
      detail: t('balance.insight.pushAndPull', { push, pull }),
    };
  };
}

function Insights({ insights }: { readonly insights: readonly Insight[] }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const textOf = useInsightText();
  return (
    <View style={styles.section}>
      <SectionHeader title={t('balance.insights')} detail={t('balance.onDevice')} />
      <ListGroup>
        {insights.map((insight) => {
          const { title, detail } = textOf(insight);
          return (
            <View key={insight.kind} accessible style={styles.insight}>
              <Symbol name="sparkle" size={14} color="accent" />
              <View style={styles.texts}>
                <Text variant="subheadStrong">{title}</Text>
                <Text variant="footnote" color="textSecondary">
                  {detail}
                </Text>
              </View>
            </View>
          );
        })}
      </ListGroup>
    </View>
  );
}

/** Bilans: how the sets of a week are spread over the body. */
export function BalanceScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const hasPlan = useBalance('plan').length > 0;
  const [chosen, setChosen] = useState<Source>('plan');
  const source = hasPlan ? chosen : 'done';
  const efforts = useBalance(source);
  const load = loadOf(efforts);
  const max = load[0]?.sets ?? 0;
  const { main, helping } = musclesOf(efforts);
  const insights = insightsOf(efforts);
  return (
    <ScreenPush title={t('balance.title')} backLabel={t('back')}>
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t(`balance.lead.${source}`)}
      </Text>
      {hasPlan ? (
        <View style={styles.switch}>
          <Segmented<Source>
            accessibilityLabel={t('balance.source')}
            value={source}
            onChange={setChosen}
            options={[
              { value: 'plan', label: t('balance.byPlan') },
              { value: 'done', label: t('balance.byDone') },
            ]}
          />
        </View>
      ) : null}
      {max === 0 ? (
        <Text variant="subhead" color="textSecondary" style={styles.lead}>
          {t('balance.empty')}
        </Text>
      ) : (
        <>
          <Appear style={styles.first}>
            <Card cornerRadius={radius.setGrid} style={styles.card}>
              <PartBars load={load} max={max} />
              <Text variant="footnote" color="textSecondary">
                {t('balance.line')}
              </Text>
            </Card>
          </Appear>
          <Appear index={1} style={styles.first}>
            <Card cornerRadius={radius.setGrid} style={styles.map}>
              <BodyMap width={MAP} main={main} helping={helping} />
              <Text variant="caption" color="textSecondary" align="center">
                {t('balance.legend')}
              </Text>
            </Card>
          </Appear>
          <Appear index={2}>
            <Insights insights={insights} />
          </Appear>
        </>
      )}
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x6, marginHorizontal: layout.titleInset },
  switch: { marginTop: spacing.x14 },
  first: { marginTop: spacing.x14 },
  card: { padding: spacing.x16, gap: spacing.x14 },
  map: { padding: spacing.x16, gap: spacing.x12, alignItems: 'center' },
  section: { marginTop: spacing.x22, gap: spacing.x12 },
  insight: {
    flexDirection: 'row',
    gap: spacing.x12,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x12,
  },
  texts: { flex: 1, gap: spacing.x2 },
}));
