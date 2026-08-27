import assert from 'node:assert/strict';
import test from 'node:test';

import { canReuseVerification, type VerificationContext, type VerificationEvidence } from '../src/verification-cache.ts';

const evidence: VerificationEvidence = {
  sourceHash: 'a'.repeat(64),
  nodeVersion: '22.18.0',
  platform: 'linux',
  architecture: 'x64',
  outputDigests: { 'contracts.json': 'digest-a', 'bundle.js': 'digest-b' },
  createdAt: 1_000,
};

function context(overrides: Partial<VerificationContext> = {}): VerificationContext {
  return {
    sourceHash: evidence.sourceHash,
    nodeVersion: evidence.nodeVersion,
    platform: evidence.platform,
    architecture: evidence.architecture,
    outputDigests: evidence.outputDigests,
    dirty: false,
    now: 1_500,
    ...overrides,
  };
}

test('verification is reused only for an exact clean context', () => {
  assert.equal(canReuseVerification(evidence, context(), 1_000), true);
  assert.equal(canReuseVerification(evidence, context({ dirty: true }), 1_000), false);
  assert.equal(canReuseVerification(evidence, context({ sourceHash: 'b'.repeat(64) }), 1_000), false);
  assert.equal(canReuseVerification(evidence, context({ outputDigests: { 'bundle.js': 'changed' } }), 1_000), false);
  assert.equal(canReuseVerification(evidence, context({ now: 2_001 }), 1_000), false);
});

