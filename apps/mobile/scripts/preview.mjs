// The screens of the app in a browser, for developers only (ADR 0044).
import { spawn } from 'node:child_process';
import path from 'node:path';

const PORT = process.env['FORMA_PREVIEW_PORT'] ?? '8090';

const server = spawn(`npx expo start --web --port ${PORT}`, {
  cwd: path.resolve(import.meta.dirname, '..'),
  env: { ...process.env, FORMA_PREVIEW: '1', BROWSER: 'none' },
  stdio: 'inherit',
  shell: true,
});
server.on('exit', (code) => process.exit(code ?? 0));
