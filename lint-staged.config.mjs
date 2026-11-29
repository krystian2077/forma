export default {
  '*.{ts,tsx,js,cjs,mjs}': ['eslint --fix --max-warnings 0 --no-warn-ignored', 'prettier --write'],
  '*.{json,yml,yaml}': 'prettier --write',
  'apps/mobile/src/**/*.{ts,tsx}': (files) =>
    `pnpm --filter mobile exec jest --findRelatedTests --passWithNoTests ${files.map((f) => JSON.stringify(f)).join(' ')}`,
};
