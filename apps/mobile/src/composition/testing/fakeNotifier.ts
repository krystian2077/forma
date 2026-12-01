export const createFakeNotifier = () => ({
  isAllowed: jest.fn(async () => true),
  ask: jest.fn(async () => true),
  replace: jest.fn(async () => undefined),
  clear: jest.fn(async () => undefined),
});
