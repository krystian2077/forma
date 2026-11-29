const base = require('./jest.config.cjs');

/** Run through `pnpm e2e:mobile`, which starts the server first. @type {import('jest').Config} */
module.exports = {
  ...base,
  roots: ['<rootDir>/e2e'],
  testMatch: ['<rootDir>/e2e/**/*.e2e.ts'],
  testTimeout: 30_000,
  coverageThreshold: undefined,
};
