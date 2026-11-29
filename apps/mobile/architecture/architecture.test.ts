import { execFileSync } from 'node:child_process';
import path from 'node:path';

interface Violation {
  readonly from: string;
  readonly rule: { readonly name: string };
}

const root = path.resolve(__dirname, '../../..');
const cli = path.join(root, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs');
const config = path.join(root, '.dependency-cruiser.cjs');

// A child process, because dependency-cruiser is ESM-only and Jest runs CommonJS.
function findViolations(targets: readonly string[]): readonly Violation[] {
  let output: string;
  try {
    output = execFileSync(
      process.execPath,
      [cli, '--config', config, '--output-type', 'json', ...targets],
      { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
  } catch (error) {
    // The CLI exits with the number of violations; the report is still on stdout.
    output = (error as { stdout: string }).stdout;
  }
  return (JSON.parse(output) as { summary: { violations: Violation[] } }).summary.violations;
}

describe('architecture', () => {
  it('has no violations in the application and design tokens', () => {
    const found = findViolations(['apps/mobile/src', 'apps/mobile/app', 'packages/design/src']);
    expect(found).toEqual([]);
  }, 120_000);

  describe('every rule catches a deliberately broken fixture', () => {
    let found: readonly Violation[] = [];

    beforeAll(() => {
      found = findViolations(['apps/mobile/architecture/fixtures']);
    }, 120_000);

    it.each([
      ['domain-is-pure', 'features/workout/domain/usesReact.ts'],
      ['domain-depends-only-on-domain', 'features/workout/domain/usesPlatform.ts'],
      ['application-depends-inwards', 'features/workout/application/usesInfrastructure.ts'],
      ['presentation-does-not-touch-infrastructure', 'features/workout/presentation/Screen.ts'],
      ['feature-internals-are-private', 'features/workout/presentation/usesPlanInternals.ts'],
      ['feature-public-api-only', 'app/route.ts'],
      ['fakes-are-for-tests', 'composition/usesFake.ts'],
      ['core-does-not-know-modules', 'features/plan/presentation/usesModule.ts'],
      ['ui-has-no-business-logic', 'ui/usesPlatform.ts'],
      ['platform-does-not-know-features', 'platform/usesUi.ts'],
      ['no-circular', 'composition/cycleA.ts'],
      ['design-tokens-are-framework-free', 'packages/design/src/usesReact.ts'],
    ])('%s', (rule, file) => {
      expect(found.some((v) => v.rule.name === rule && v.from.endsWith(file))).toBe(true);
    });
  });
});
