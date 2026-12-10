import assert from 'node:assert/strict';
import test from 'node:test';

import { assertProfileContract, bindProfileAtBuildTime, buildArtifactPlan } from '../src/profiles.ts';

test('each application owns its runtime and consumes the shared contracts', () => {
  const operations = buildArtifactPlan('operations');
  const support = buildArtifactPlan('support');

  assert.equal(operations.selectionMode, 'build-time-only');
  assert.notEqual(operations.applicationRoot, support.applicationRoot);
  assert.equal(operations.includedRuntime, `${operations.applicationRoot}/runtime`);
  assert.equal(support.includedRuntime, `${support.applicationRoot}/runtime`);
  assert.equal(operations.excludedRuntime, support.includedRuntime);
  assert.equal(support.excludedRuntime, operations.includedRuntime);
  assert.equal(operations.sharedPackage, support.sharedPackage);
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

