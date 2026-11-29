// Copies content/ into one file that travels with the app, so it works before the first connection.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { v5 } from 'uuid';

const root = path.resolve(import.meta.dirname, '../../../content');
const standard = path.resolve(import.meta.dirname, '../src/platform/content/bundled.json');
// A test packs into another place and compares.
const target = process.argv[2] ?? standard;
// Frozen: the server derives the same ids (docs/design/001).
const NAMESPACE = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';

const read = (folder, kind) =>
  readdirSync(path.join(root, folder))
    .sort()
    .map((file) => {
      const data = JSON.parse(readFileSync(path.join(root, folder, file), 'utf8'));
      const key = path.basename(file, '.json');
      const { draft, ...published } = data;
      return { id: v5(`${kind}:${key}`, NAMESPACE), draft, data: published };
    })
    .filter(({ draft }) => !draft)
    .map(({ id, data }) => ({ id, data }));

const content = { exercises: read('exercises', 'exercise'), programs: read('programs', 'program') };
const hash = createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 16);
writeFileSync(target, `${JSON.stringify({ hash, ...content })}\n`);
