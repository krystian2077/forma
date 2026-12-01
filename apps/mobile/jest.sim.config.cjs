const base = require('./jest.config.cjs');

/** `pnpm --filter mobile simulate`: people who live with the app for weeks. @type {import('jest').Config} */
module.exports = {
  ...base,
  roots: ['<rootDir>/simulation'],
  testMatch: ['<rootDir>/simulation/**/*.sim.ts'],
  testTimeout: 3_000_000,
  coverageThreshold: undefined,
};
