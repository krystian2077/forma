const preset = require('jest-expo/ios/jest-preset');

// Published as ES modules only.
const [packages, ...otherPatterns] = preset.transformIgnorePatterns;
const transformIgnorePatterns = [packages.replace('(?!', '(?!uuid/|'), ...otherPatterns];

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/ios',
  setupFiles: ['<rootDir>/jest.setup.cjs'],
  setupFilesAfterEnv: ['<rootDir>/jest.setupAfterEnv.cjs'],
  resolver: '<rootDir>/jest.resolver.cjs',
  transformIgnorePatterns,
  roots: ['<rootDir>/src', '<rootDir>/architecture'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1', '^@assets/(.*)$': '<rootDir>/assets/$1' },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/index.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/testing/**',
  ],
  coverageThreshold: {
    './src/core/domain/': { lines: 95, branches: 95, functions: 95, statements: 95 },
    './src/features/history/domain/': { lines: 95, branches: 95, functions: 95 },
    './src/features/workout/domain/': { lines: 95, branches: 95, functions: 95 },
    './src/features/sync/application/': { lines: 90, branches: 90, functions: 90 },
    './src/features/account/application/': { lines: 90, branches: 90, functions: 90 },
  },
};
