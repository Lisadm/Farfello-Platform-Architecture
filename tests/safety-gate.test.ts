import assert from 'node:assert/strict';
import test from 'node:test';

import { buildRedactedTrace, combineClassifierDecisions } from '../src/classifier-safety.ts';
import type { ClassificationDecision } from '../src/contracts.ts';

const safe: ClassificationDecision = {
  action: 'collect_more_data',
  risk: 'low',
  intent: 'request',
  confidence: 0.9,
  autoReplyRequested: true,
};

test('automatic reply requires agreement from both classifiers', () => {
  const secondary: ClassificationDecision = { ...safe, action: 'manager_review', autoReplyRequested: false };
  const result = combineClassifierDecisions(safe, secondary);

  assert.equal(result.action, 'manager_review');
  assert.equal(result.operatorAttentionRequired, true);
  assert.equal(result.autoReplyAllowed, false);
});

test('attention is the union of both classifier decisions', () => {
  const primary: ClassificationDecision = { ...safe, action: 'ignore', autoReplyRequested: false };
  const secondary: ClassificationDecision = { ...safe, action: 'security_review', risk: 'high' };
  const result = combineClassifierDecisions(primary, secondary);

  assert.equal(result.action, 'security_review');
  assert.equal(result.risk, 'high');
  assert.equal(result.operatorAttentionRequired, true);
});

test('trace contains a digest and bounded decisions, never raw mail text', () => {
  const effective = combineClassifierDecisions(safe, safe);
  const trace = buildRedactedTrace(
    { tenant: 'demo', mailbox: 'inbox', uidValidity: 1, uid: 42 },
    safe,
    safe,
    effective,
  );

  assert.match(trace.messageDigest, /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(trace).includes('mail body'), false);
  assert.deepEqual(Object.keys(trace).sort(), [
    'autoReplyAllowed',
    'effectiveAction',
    'messageDigest',
    'operatorAttentionRequired',
    'primaryAction',
    'schemaVersion',
    'secondaryAction',
  ]);
});

