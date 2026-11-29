/** The smallest file the server could send. */
export const data = (key: string, version = 1, name = key) => ({
  base_key: key,
  name_pl: name,
  name_en: key,
  equipment: 'cable',
  primary_muscles: ['lats'],
  mechanic: 'compound',
  level: 'beginner',
  unilateral: false,
  default_set_type: 'weight_reps',
  technique_pl: { start: '', steps: [], mistakes: [] },
  source: 'test',
  license: 'own',
  version,
});
