// Fails when a tracked text file contains a private word. The words themselves are never in the
// repository: locally they come from the ignored .private-words, in CI from a secret.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const LOCAL_LIST = '.private-words';
const BINARY = /\.(png|jpe?g|pdf|ttf)$/i;
const LARGE_OUTPUT = 64 * 1024 * 1024;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: LARGE_OUTPUT });

const source =
  process.env.PRIVATE_WORDS ?? (existsSync(LOCAL_LIST) ? readFileSync(LOCAL_LIST, 'utf8') : '');
const words = source
  .split('\n')
  .map((word) => word.trim().toLowerCase())
  .filter(Boolean);

if (words.length === 0) {
  console.log('No private word list here, skipping');
} else {
  const files = git('ls-files', '-z')
    .split('\0')
    .filter((file) => file && !BINARY.test(file));
  // The index, not the working copy: this is what a commit would publish.
  const leaking = files.filter((file) => {
    const content = git('show', `:${file}`).toLowerCase();
    return words.some((word) => content.includes(word));
  });
  // Only file names are printed, because the log of a public repository is public too.
  if (leaking.length > 0) {
    console.error(`Private words found in:\n${leaking.join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log(`No private words in ${files.length} files`);
  }
}
