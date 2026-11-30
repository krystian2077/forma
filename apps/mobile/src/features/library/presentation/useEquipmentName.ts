import { useTranslation } from 'react-i18next';

const KINDS = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'bodyweight',
  'band',
  'kettlebell',
  'smith',
  'ez_bar',
  'cardio_machine',
  'other',
] as const;

const isKind = (text: string): text is (typeof KINDS)[number] =>
  (KINDS as readonly string[]).includes(text);

/** Exercises without a description of their equipment have only its kind, which is a key. */
export function useEquipmentName(): (equipment: string) => string {
  const { t } = useTranslation();
  return (equipment) => (isKind(equipment) ? t(`equipment.${equipment}`) : equipment);
}
