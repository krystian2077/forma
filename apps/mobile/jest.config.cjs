/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/ios',
  setupFiles: ['<rootDir>/jest.setup.cjs'],
  resolver: 'react-native-reanimated/jest/resolver.js',
  roots: ['<rootDir>/src', '<rootDir>/architecture'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1', '^@assets/(.*)$': '<rootDir>/assets/$1' },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/index.ts', '!src/**/*.test.{ts,tsx}'],
  coverageThreshold: {
    './src/core/domain/': { lines: 95, branches: 95, functions: 95, statements: 95 },
  },
};
