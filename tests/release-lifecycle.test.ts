import assert from 'node:assert/strict';
import test from 'node:test';

import { GuardedReleaseController, type ReleaseManifest } from '../src/release-lifecycle.ts';

const healthy = { candidateHealth: () => true, postActivationHealth: () => true };

function manifest(releaseId: string, profile: 'operations' | 'support', parentReleaseId: string | null): ReleaseManifest {
  return { releaseId, profile, parentReleaseId, sourceHash: releaseId[0].repeat(64) };
}

test('profiles activate and roll back independently', () => {
  const controller = new GuardedReleaseController();
  controller.deploy(manifest('alpha', 'operations', null), healthy);
  controller.deploy(manifest('beta', 'support', null), healthy);

  const result = controller.deploy(manifest('charlie', 'operations', 'alpha'), {
    candidateHealth: () => true,
    postActivationHealth: () => false,
  });

  assert.equal(result.status, 'rolled_back');
  assert.equal(controller.active.get('operations')?.releaseId, 'alpha');
  assert.equal(controller.active.get('support')?.releaseId, 'beta');
});

test('stale production parent fails closed', () => {
  const controller = new GuardedReleaseController();
  controller.deploy(manifest('alpha', 'operations', null), healthy);
  assert.throws(() => controller.deploy(manifest('beta', 'operations', null), healthy), /stale production parent/);
});

test('candidate failure leaves production untouched', () => {
  const controller = new GuardedReleaseController();
  controller.deploy(manifest('alpha', 'operations', null), healthy);
  assert.throws(
    () =>
      controller.deploy(manifest('beta', 'operations', 'alpha'), {
        candidateHealth: () => false,
        postActivationHealth: () => true,
      }),
    /candidate health check failed/,
  );
  assert.equal(controller.active.get('operations')?.releaseId, 'alpha');
});

test('an identical release retry is idempotent', () => {
  const controller = new GuardedReleaseController();
  const release = manifest('alpha', 'operations', null);
  controller.deploy(release, healthy);
  assert.equal(controller.deploy(release, healthy).status, 'unchanged');
});

