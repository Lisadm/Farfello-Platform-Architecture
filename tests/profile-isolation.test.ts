import assert from 'node:assert/strict';
import test from 'node:test';

import { assertProfileContract, bindProfileAtBuildTime, buildArtifactPlan } from '../src/profiles.ts';

test('each build includes exactly one product runtime', () => {
  const operations = buildArtifactPlan('operations');
  const support = buildArtifactPlan('support');

  assert.equal(operations.selectionMode, 'build-time-only');
  assert.notEqual(operations.includedRuntime, operations.excludedRuntime);
  assert.notEqual(support.includedRuntime, support.excludedRuntime);
  assert.notEqual(operations.includedRuntime, support.includedRuntime);
});

test('profiles expose capabilities but no technical settings', () => {
  const profile = bindProfileAtBuildTime('operations');
  assert.doesNotThrow(() => assertProfileContract(profile));
  assert.deepEqual(Object.keys(profile).sort(), ['capabilities', 'defaultCapability', 'displayName', 'id', 'navigation']);
});

test('navigation cannot reference a disabled capability', () => {
  assert.throws(
    () =>
      assertProfileContract({
        id: 'support',
        displayName: 'Broken profile',
        capabilities: ['mail'],
        defaultCapability: 'mail',
        navigation: ['mail', 'analytics'],
      }),
    /not enabled/,
  );
});

