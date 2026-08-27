import assert from 'node:assert/strict';
import test from 'node:test';

import { claimJob, completeJob, createJob, failJob } from '../src/state-machine.ts';

test('only the live lease owner can complete a job', () => {
  const claimed = claimJob(createJob('job-1', 'conversation-1', 100), 'worker-a', 100, 50);
  assert.throws(() => completeJob(claimed, 'worker-b', 120), /live lease/);
  assert.equal(completeJob(claimed, 'worker-a', 120).state, 'completed');
});

test('an expired lease can be reclaimed safely', () => {
  const first = claimJob(createJob('job-1', 'conversation-1', 100), 'worker-a', 100, 50);
  const second = claimJob(first, 'worker-b', 151, 50);
  assert.equal(second.leaseOwner, 'worker-b');
  assert.equal(second.attempts, 2);
});

test('retry schedule eventually reaches a terminal failure', () => {
  const first = claimJob(createJob('job-1', 'conversation-1', 100), 'worker-a', 100, 50);
  const pending = failJob(first, 'worker-a', 120, [60]);
  assert.equal(pending.state, 'pending');
  assert.equal(pending.nextAttemptAt, 180);

  const second = claimJob(pending, 'worker-b', 180, 50);
  assert.equal(failJob(second, 'worker-b', 190, [60]).state, 'failed');
});

