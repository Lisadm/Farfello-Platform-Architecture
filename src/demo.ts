import { combineClassifierDecisions } from './classifier-safety.ts';
import type { ClassificationDecision } from './contracts.ts';
import { buildArtifactPlan } from './profiles.ts';
import { DemoRegistry, resolveDraft } from './registry-drafts.ts';
import { GuardedReleaseController } from './release-lifecycle.ts';
import { claimJob, completeJob, createJob } from './state-machine.ts';

const profilePlan = buildArtifactPlan('operations');
console.log(`profile=${profilePlan.profile.id} selection=${profilePlan.selectionMode}`);
console.log(`included=${profilePlan.includedRuntime} excluded=${profilePlan.excludedRuntime}`);

const primary: ClassificationDecision = {
  action: 'collect_more_data',
  risk: 'low',
  intent: 'request',
  confidence: 0.93,
  autoReplyRequested: true,
};
const secondary: ClassificationDecision = { ...primary, confidence: 0.88 };
const decision = combineClassifierDecisions(primary, secondary);
console.log(`action=${decision.action} auto_reply=${decision.autoReplyAllowed}`);

const now = Date.now();
const claimed = claimJob(createJob('job-demo', 'conversation-demo', now), 'worker-a', now, 30_000);
console.log(`job=${completeJob(claimed, 'worker-a', now + 1).state}`);

const releases = new GuardedReleaseController();
const result = releases.deploy(
  {
    releaseId: 'operations-demo-001',
    profile: 'operations',
    sourceHash: 'a'.repeat(64),
    parentReleaseId: null,
  },
  { candidateHealth: () => true, postActivationHealth: () => true },
);
console.log(`release=${result.status} active=${result.activeReleaseId}`);


const registry = new DemoRegistry('Review scheduled');
const openedByTwoEditors = registry.read();
registry.save({ base: openedByTwoEditors, note: 'Sample checked' });
const stale = registry.save({ base: openedByTwoEditors, note: 'Photo added' });
if (stale.kind !== 'conflict') throw new Error('Expected a stale write conflict');
console.log(`registry=${stale.kind} revision=${stale.current.revision} draft_retained=true`);
const recovery = registry.save(resolveDraft(stale, 'Sample checked; photo added'));
if (recovery.kind !== 'saved') throw new Error('Expected the reviewed draft to save');
console.log(`registry=${recovery.kind} revision=${recovery.row.revision}`);
