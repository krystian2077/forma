/* global beforeEach, afterEach, jest */
// What React complains about in the console is a red screen on the phone, so it fails the test.
// The same for a warning that only a log would show otherwise.
let complaints = [];

beforeEach(() => {
  complaints = [];
  jest.spyOn(console, 'error').mockImplementation((...args) => {
    complaints.push(args.map(String).join(' '));
  });
});

afterEach(() => {
  const found = complaints;
  complaints = [];
  if (found.length > 0) throw new Error(`Unexpected console.error:\n${found.join('\n')}`);
});
