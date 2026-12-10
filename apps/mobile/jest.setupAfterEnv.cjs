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

// VoiceOver reads a control by its name: a label or the text inside it. A control without
// one is read as just "button", so every rendered screen of every test checks it (docs/15).
const INTERACTIVE = /^(button|link|tab|switch|checkbox|radio|togglebutton|adjustable|keyboardkey)$/;

afterEach(() => {
  // `pure` shares the screen with the tests and adds no cleanup of its own.
  const { screen } = require('@testing-library/react-native/pure');
  const {
    computeAccessibleName,
  } = require('@testing-library/react-native/dist/helpers/accessibility');
  let controls;
  try {
    controls = screen.queryAllByRole(INTERACTIVE);
  } catch {
    return; // nothing rendered
  }
  const nameless = controls.filter((control) => !computeAccessibleName(control).trim());
  if (nameless.length > 0) {
    const where = nameless.map((control) => `${control.props.testID ?? control.type}`).join(', ');
    throw new Error(`${nameless.length} control(s) without a name for VoiceOver: ${where}`);
  }
});
