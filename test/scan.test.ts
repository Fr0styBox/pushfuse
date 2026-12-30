import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scan } from '../src/scan.ts';
import { wf } from './helpers.ts';

function findingsFor(runsOn: string) {
  const workflow = wf(`on: push
jobs:
  build:
    runs-on: ${runsOn}
    timeout-minutes: 30
    steps: []
`);
  const result = scan(
    { workflows: [workflow], errors: [] },
    { scenario: { branch: 'feature/x', defaultBranch: 'main', pullRequest: true }, pushes: 50, gap: 5 },
  );
  return result.findings;
}

test('does not call large Linux or Windows runners macOS', () => {
  for (const runsOn of ['ubuntu-latest-64-cores', 'windows-latest-16-cores']) {
    const problems = findingsFor(runsOn).map((f) => f.problem);
    assert.ok(!problems.some((p) => p.includes('uses macOS')), `${runsOn}: ${problems.join('; ')}`);
  }
});

test('still reports macOS runners', () => {
  for (const runsOn of ['macos-latest', 'macos-15-large', 'macos-15-xlarge']) {
    const finding = findingsFor(runsOn).find((f) => f.problem.includes('uses macOS'));
    assert.ok(finding, runsOn);
    assert.equal(finding.level, 'medium');
  }
});
