import { writeFileSync } from 'node:fs';

import { live, type Report } from './life';
import { anybody, everyPair, type Traits } from './person';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const SHARD = Number(process.env['SIM_SHARD'] ?? 0);
const SHARDS = Number(process.env['SIM_SHARDS'] ?? 1);
const RANDOM = Number(process.env['SIM_RANDOM'] ?? 0);
const WEEKS = Number(process.env['SIM_WEEKS'] ?? 26);
const LIMIT = Number(process.env['SIM_LIMIT'] ?? 1e9);

it('everybody lives', async () => {
  const people: readonly Traits[] = [
    ...everyPair(7),
    ...Array.from({ length: RANDOM }, (_, index) => anybody(1000 + index)),
  ];
  const results: { seed: number; traits: Traits; report: Report | null; error: string }[] = [];
  for (let seed = SHARD; seed < Math.min(LIMIT, people.length); seed += SHARDS) {
    const traits = people[seed];
    if (!traits) continue;
    try {
      results.push({ seed, traits, report: await live(traits, seed, WEEKS), error: '' });
    } catch (error) {
      results.push({
        seed,
        traits,
        report: null,
        error: String((error as Error).stack).slice(0, 700),
      });
    }
    writeFileSync(
      `${process.env['SIM_OUT'] ?? '.'}/sim-${SHARD}.json`,
      JSON.stringify({ total: people.length, results }),
    );
  }
});
