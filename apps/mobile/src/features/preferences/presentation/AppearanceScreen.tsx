import { ACCENT_NAMES, createTheme, radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { useSetting } from '@/features/settings';
import { View } from 'react-native';

import {
  BodyFigure,
  Card,
  FigureContext,
  FIGURES,
  LineChart,
  makeStyles,
  PrimaryButton,
  ScreenPush,
  SectionHeader,
  Segmented,
  Text,
  Touchable,
  useThemeControls,
} from '@/ui';

import { IconRow } from './SettingRows';

const NONE: readonly string[] = [];
const SWATCH = 40;
const RING = 2;
const TREND = [30, 30, 32.5, 32.5, 35, 35, 40];

function Preview() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Card cornerRadius={radius.cardHero} style={styles.preview}>
        <Text variant="eyebrowCaps" color="accent" isUppercase>
          {t('settings.preview')}
        </Text>
        <Text variant="title2">{t('settings.previewName')}</Text>
        <LineChart values={TREND} labels={[]} accessibilityLabel="" />
        <PrimaryButton label={t('workout.start')} isQuiet />
      </Card>
    </View>
  );
}

export function Accents() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { choice, change } = useThemeControls();
  return (
    <Card style={styles.accents}>
      {ACCENT_NAMES.map((accent) => {
        const isSelected = accent === choice.accent;
        const color = createTheme({ ...choice, accent }).colors.accent;
        return (
          <Touchable
            key={accent}
            accessibilityRole="radio"
            accessibilityLabel={t(`accent.${accent}`)}
            accessibilityState={{ checked: isSelected }}
            feedback="selection"
            onPress={() => change({ accent })}
            style={styles.accent}
          >
            <View style={[styles.ring, isSelected && { borderColor: color }]}>
              <View style={[styles.swatch, { backgroundColor: color }]} />
            </View>
            <Text
              variant="caption"
              color={isSelected ? 'text' : 'textSecondary'}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.3}
            >
              {t(`accent.${accent}`)}
            </Text>
          </Touchable>
        );
      })}
    </Card>
  );
}

const FIGURE_WIDTH = 62;
const SHOWN = ['quads', 'chest', 'abs', 'shoulders_front', 'biceps'];

/** Chosen by what one sees, and never asked about: the middle one is there from the start. */
function Figures() {
  const { t } = useTranslation();
  const styles = useStyles();
  const [figure, setFigure] = useSetting('appearance.figure');
  return (
    <>
      <SectionHeader title={t('settings.figure.title')} />
      <Card style={styles.figures}>
        {FIGURES.map((one) => (
          <Touchable
            key={one}
            accessibilityRole="radio"
            accessibilityLabel={t(`settings.figure.${one}`)}
            accessibilityState={{ checked: one === figure }}
            feedback="selection"
            onPress={() => setFigure(one)}
            style={[styles.figure, one === figure && styles.chosen]}
          >
            <FigureContext value={one}>
              <BodyFigure side="front" width={FIGURE_WIDTH} main={SHOWN} helping={NONE} />
            </FigureContext>
            <Text
              variant="caption"
              color={one === figure ? 'text' : 'textSecondary'}
              maxFontSizeMultiplier={1.3}
            >
              {t(`settings.figure.${one}`)}
            </Text>
          </Touchable>
        ))}
      </Card>
    </>
  );
}

/** D6. The icon of the app follows the color, if the person wants it (R-201). */
export function AppearanceScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const [mode, setMode] = useSetting('appearance.mode');
  const [background, setBackground] = useSetting('appearance.background');
  const { choice } = useThemeControls();
  return (
    <ScreenPush title={t('settings.appearance')} backLabel={t('back')}>
      <View style={styles.content}>
        <Preview />
        <SectionHeader title={t('settings.color')} detail={t(`accent.${choice.accent}`)} />
        <Accents />
        <SectionHeader title={t('settings.item.mode.title')} />
        <Segmented
          accessibilityLabel={t('settings.item.mode.title')}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'dark', label: t('settings.mode.dark') },
            { value: 'light', label: t('settings.mode.light') },
            { value: 'system', label: t('settings.mode.system') },
          ]}
        />
        {mode === 'light' ? null : (
          <>
            <SectionHeader title={t('settings.item.background.title')} />
            <Segmented
              accessibilityLabel={t('settings.item.background.title')}
              value={background}
              onChange={setBackground}
              options={[
                { value: 'black', label: t('settings.background.black') },
                { value: 'graphite', label: t('settings.background.graphite') },
              ]}
            />
          </>
        )}
        <Card>
          <IconRow />
        </Card>
        <Figures />
      </View>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  figures: { flexDirection: 'row', justifyContent: 'space-around', padding: spacing.x10 },
  figure: {
    alignItems: 'center',
    gap: spacing.x8,
    padding: spacing.x10,
    borderRadius: radius.cardSmall,
    borderCurve: 'continuous',
    borderWidth: RING,
    borderColor: 'transparent',
  },
  chosen: { borderColor: colors.accent },
  content: { marginTop: spacing.x14, gap: spacing.x14 },
  preview: { padding: spacing.x18, gap: spacing.x10 },
  accents: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: spacing.x16,
    paddingHorizontal: spacing.x8,
    rowGap: spacing.x16,
  },
  accent: { width: '25%', alignItems: 'center', gap: spacing.x6 },
  ring: {
    padding: spacing.x4,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: RING,
    borderColor: 'transparent',
  },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: 13, borderCurve: 'continuous' },
}));
