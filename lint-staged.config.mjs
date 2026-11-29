export default {
  '*.{ts,tsx,js,cjs,mjs}': ['eslint --fix --max-warnings 0 --no-warn-ignored', 'prettier --write'],
  '*.{json,yml,yaml}': 'prettier --write',
  'backend/**/*.py': (files) => {
    const list = files.map((f) => JSON.stringify(f)).join(' ');
    return [
      `uv run --directory backend ruff check --fix ${list}`,
      `uv run --directory backend ruff format ${list}`,
    ];
  },
  'apps/mobile/src/**/*.{ts,tsx}': (files) =>
    `pnpm --filter mobile exec jest --findRelatedTests --passWithNoTests ${files.map((f) => JSON.stringify(f)).join(' ')}`,
};
