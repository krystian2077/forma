import boundaries from 'eslint-plugin-boundaries';
import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import { plugin as typescript } from 'typescript-eslint';

const layer = (type, pattern) => ({ type, pattern });
const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

const CORE = ['core-domain', 'core-application'];
const FEATURE_LAYERS = ['feature-domain', 'feature-application'];

const COLOR_LITERAL = {
  selector: 'Literal[value=/^(#[0-9a-fA-F]{3,8}$|rgba?\\()/]',
  message: 'Colors come from @forma/design tokens.',
};

const LETTERS = '/\\p{L}{2}/u';
const TEXT_PROPS = '/^(label|title|description|eyebrow|accessibilityLabel|backLabel)$/';
// Texts come from i18n. The gallery is development-only and stays Polish.
const HARD_CODED_TEXT = [
  `JSXText[value=${LETTERS}]`,
  `JSXAttribute[name.name=${TEXT_PROPS}] > Literal[value=${LETTERS}]`,
].map((selector) => ({ selector, message: 'Texts come from i18n (pl.json, en.json).' }));

export default defineConfig([
  globalIgnores([
    '**/node_modules',
    '**/dist',
    '**/coverage',
    '**/.expo',
    // Worktrees of parallel Claude Code sessions: other branches, checked in their own runs.
    '.claude',
    'makieta',
    'docs',
    // A research tool, not a part of the app; to be cut into pieces together with the engine (docs/22).
    'apps/mobile/simulation',
    'backend',
    'packages/api/src/schema.ts',
    'apps/mobile/architecture/fixtures',
    'apps/mobile/src/platform/db/migrations',
  ]),
  ...expoConfig,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    settings: {
      react: { version: '19.3' },
      'import/resolver': {
        typescript: {
          noWarnOnMultipleProjects: true,
          project: [
            'apps/mobile/tsconfig.json',
            'packages/design/tsconfig.json',
            'packages/api/tsconfig.json',
          ],
        },
      },
    },
    plugins: { '@typescript-eslint': typescript },
    rules: {
      complexity: ['error', 10],
      'max-params': ['error', 3],
      'max-lines': ['error', 300],
      'max-depth': ['error', 3],
      'no-console': 'error',
      'import/no-cycle': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['apps/mobile/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}', '**/testing/**'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        layer('core-domain', 'src/core/domain'),
        layer('core-application', 'src/core/application'),
        layer('feature-domain', 'src/features/*/domain'),
        layer('feature-application', 'src/features/*/application'),
        layer('feature-infrastructure', 'src/features/*/infrastructure'),
        layer('feature-presentation', 'src/features/*/presentation'),
        layer('feature', 'src/features/*'),
        layer('module', 'src/modules/*'),
        layer('platform', 'src/platform'),
        layer('ui', 'src/ui'),
        layer('composition', 'src/composition'),
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            allow('core-domain', ['core-domain']),
            allow('core-application', CORE),
            allow('feature-domain', ['core-domain', 'feature-domain']),
            allow('feature-application', [...CORE, ...FEATURE_LAYERS]),
            allow('feature-infrastructure', [
              ...CORE,
              ...FEATURE_LAYERS,
              'feature-infrastructure',
              'platform',
            ]),
            allow('feature-presentation', [
              ...CORE,
              ...FEATURE_LAYERS,
              'feature-presentation',
              'feature',
              'ui',
              'platform',
              'composition',
            ]),
            allow('feature', [...FEATURE_LAYERS, 'feature-infrastructure', 'feature-presentation']),
            allow('module', [...CORE, 'feature', 'ui', 'platform', 'module']),
            allow('platform', [...CORE, 'platform']),
            allow('ui', ['core-application', 'ui']),
            allow('composition', [...CORE, 'feature', 'module', 'platform', 'ui', 'composition']),
          ],
        },
      ],
      'no-restricted-syntax': ['error', COLOR_LITERAL],
    },
  },
  {
    files: ['apps/mobile/src/{features,modules,ui,composition}/**/*.tsx'],
    ignores: ['**/*.test.tsx', 'apps/mobile/src/features/devtools/**'],
    rules: { 'no-restricted-syntax': ['error', COLOR_LITERAL, ...HARD_CODED_TEXT] },
  },
  {
    files: ['apps/mobile/{app,src}/**/*.{ts,tsx}'],
    ignores: ['apps/mobile/src/ui/charts/SkiaCanvas.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@shopify/react-native-skia',
              importNames: ['Canvas'],
              message: 'Use SkiaCanvas: a bare Canvas stays empty after a return from background.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/mobile/app/**/*.tsx'],
    rules: { 'no-restricted-syntax': ['error', COLOR_LITERAL] },
  },
  {
    // Dev-only routes need a require inside a dead branch to stay out of production bundles.
    files: ['apps/mobile/app/(dev)/*.tsx'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['apps/mobile/src/**/domain/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Use the Clock port.' },
        { object: 'Math', property: 'random', message: 'Use the IdGenerator port.' },
      ],
      'no-restricted-syntax': [
        'error',
        COLOR_LITERAL,
        {
          selector: 'NewExpression[callee.name="Date"][arguments.length=0]',
          message: 'Use the Clock port.',
        },
      ],
    },
  },
  { settings: { react: { version: '19.3' } } },
  prettier,
]);
