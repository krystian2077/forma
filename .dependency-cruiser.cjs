/**
 * Architecture rules (docs/17 §2). Every rule has a deliberately broken fixture in
 * apps/mobile/architecture/fixtures, so a rule that stops matching fails the tests.
 */
// Non-capturing, so that $1 in a rule refers to the feature name.
const SRC = '(?:^|/)src';
const LIBRARIES =
  '(react|react-native|react-i18next|expo|@expo|@shopify|drizzle-orm|zustand|i18next)';
const FRAMEWORKS = `(^|node_modules/)${LIBRARIES}([/-]|$)`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Cycles make layers impossible to reason about.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      comment: 'Domain knows nothing about React, Expo, storage or the network.',
      from: { path: `${SRC}/(core|features/[^/]+)/domain/` },
      to: { path: FRAMEWORKS },
    },
    {
      name: 'domain-depends-only-on-domain',
      severity: 'error',
      from: { path: `${SRC}/(core|features/[^/]+)/domain/` },
      to: { path: `${SRC}/`, pathNot: `${SRC}/(core/domain/|features/[^/]+/domain/)` },
    },
    {
      name: 'application-depends-inwards',
      severity: 'error',
      from: { path: `${SRC}/(core|features/[^/]+)/application/` },
      to: {
        path: [
          `${SRC}/features/[^/]+/(infrastructure|presentation)/`,
          `${SRC}/(platform|ui|composition|modules)/`,
          FRAMEWORKS,
        ],
      },
    },
    {
      name: 'presentation-does-not-touch-infrastructure',
      severity: 'error',
      from: { path: `${SRC}/features/[^/]+/presentation/` },
      to: { path: `${SRC}/features/[^/]+/infrastructure/` },
    },
    {
      name: 'feature-internals-are-private',
      severity: 'error',
      comment: 'Other features are reached through features/<x>/index.ts only.',
      from: { path: `${SRC}/features/([^/]+)/` },
      to: {
        path: `${SRC}/features/`,
        pathNot: [`${SRC}/features/$1/`, `${SRC}/features/[^/]+/index\\.ts$`],
      },
    },
    {
      name: 'feature-public-api-only',
      severity: 'error',
      from: { path: `(^|/)app/|${SRC}/(modules|composition)/` },
      // Fakes are internals too, but tests of the composition need them; see the rule below.
      to: { path: `${SRC}/features/[^/]+/[^/]+/`, pathNot: `${SRC}/features/[^/]+/testing/` },
    },
    {
      name: 'fakes-are-for-tests',
      severity: 'error',
      from: { pathNot: '(\.test\.tsx?$|/testing/)' },
      to: { path: `${SRC}/.*/testing/` },
    },
    {
      name: 'core-does-not-know-modules',
      severity: 'error',
      comment: 'Modules plug into slots; only the composition root lists them.',
      from: { path: `${SRC}/(core|features|platform|ui)/` },
      to: { path: `${SRC}/modules/` },
    },
    {
      name: 'ui-has-no-business-logic',
      severity: 'error',
      comment: 'UI talks to the outside through ports, never through adapters or features.',
      from: { path: `${SRC}/ui/` },
      to: { path: `${SRC}/(features|platform|composition|modules|core/domain)/` },
    },
    {
      name: 'platform-does-not-know-features',
      severity: 'error',
      from: { path: `${SRC}/platform/` },
      to: { path: `${SRC}/(features|modules|ui|composition)/` },
    },
    {
      name: 'design-tokens-are-framework-free',
      severity: 'error',
      from: { path: 'packages/design/src/' },
      to: { path: FRAMEWORKS },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.(png|ttf)$' },
    tsConfig: { fileName: 'apps/mobile/tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      extensions: ['.ts', '.tsx', '.js', '.json'],
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
