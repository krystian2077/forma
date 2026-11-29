// Starts PostgreSQL in Docker, migrates and runs Django where a phone in the same network sees it.
import { spawnSync } from 'node:child_process';

const run = (command, ...args) => {
  const { status } = spawnSync(command, args, { cwd: 'backend', stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
};

run('docker', 'compose', 'up', '--detach', '--wait');
run('uv', 'run', 'python', 'manage.py', 'migrate', '--verbosity', '0');
run('uv', 'run', 'python', 'manage.py', 'createcachetable');
run('uv', 'run', 'python', 'manage.py', 'runserver', '0.0.0.0:8000');
