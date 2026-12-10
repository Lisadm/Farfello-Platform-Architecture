import assert from 'node:assert/strict';
import test from 'node:test';

import { GuardedReleaseController, type ReleaseManifest } from '../src/release-lifecycle.ts';
import { ReleaseDemo } from '../docs/release-demo.js';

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

test('browser scenarios stage and roll back one product at a time', () => {
  const demo = new ReleaseDemo();
  const blocked = demo.run('operations', 'candidate_failed');
  assert.equal(blocked.status, 'blocked');
  assert.equal(blocked.activeReleaseId, 'OPS-01');
  assert.equal(blocked.stages.some(({ name }) => name === 'Версия активирована'), false);

  const activated = demo.run('support', 'healthy');
  assert.equal(activated.activeReleaseId, 'SUP-02');

  const rolledBack = demo.run('operations', 'post_activation_failed');
  assert.equal(rolledBack.status, 'rolled_back');
  assert.equal(rolledBack.manifest.releaseId, 'OPS-03');
  assert.equal(rolledBack.activeReleaseId, 'OPS-01');
  assert.equal(demo.activeRelease('support'), 'SUP-02');
});

