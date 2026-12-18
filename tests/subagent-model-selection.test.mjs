import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

for (const file of ['cordis.patch.yml']) {
  test(`${file} enables model selection for spawn subagent only`, () => {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const match = text.match(/toolName: subagent\s*\n\s*modelSelection: true\s*\n\s*modelDiscovery: true/g);
    assert.equal(match?.length, 1);
    assert.doesNotMatch(text, /toolName: subagent_fork\s*\n\s*modelSelection: true/);
  });
}
