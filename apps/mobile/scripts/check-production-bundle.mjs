// Exports the production iOS bundle and proves that development screens are not inside.
import { execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// ASCII-only, so it does not matter whether Metro escapes Polish letters.
const APP_MARKER = 'Zacznijmy od planu';
const DEV_MARKERS = ['GalleryScreen', 'DevPanelSection', 'Spokojny pusty stan bez przycisku'];
// The preview in a browser (ADR 0044) has no business on a phone.
const PREVIEW_MARKERS = ['forma-preview', 'react-native-stylesheet', 'Statement closed'];
// Nor the entrance of the build for Maestro (ADR 0059).
const E2E_MARKERS = ['e2e.invalid'];
const env = { ...process.env, FORMA_PREVIEW: '', FORMA_E2E: '' };

const project = path.resolve(import.meta.dirname, '..');
const output = mkdtempSync(path.join(tmpdir(), 'forma-bundle-'));

try {
  execSync(`npx expo export --platform ios --no-bytecode --output-dir "${output}"`, {
    cwd: project,
    env,
    stdio: 'inherit',
  });
  const bundle = readdirSync(output, { recursive: true })
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(path.join(output, file), 'utf8'))
    .join('\n');
  if (!bundle.includes(APP_MARKER)) throw new Error('The bundle does not contain the app itself');
  const leaked = [...DEV_MARKERS, ...PREVIEW_MARKERS, ...E2E_MARKERS].filter((marker) =>
    bundle.includes(marker),
  );
  if (leaked.length > 0) throw new Error(`Development code in the bundle: ${leaked.join(', ')}`);
  console.log(`Production bundle OK (${Math.round(bundle.length / 1024)} KB of JavaScript)`);
} finally {
  rmSync(output, { recursive: true, force: true });
}
