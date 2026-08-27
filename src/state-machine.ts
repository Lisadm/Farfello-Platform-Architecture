export type JobState = 'pending' | 'processing' | 'completed' | 'failed';

export interface MailJob {
  readonly id: string;
  readonly conversationKey: string;
  state: JobState;
  attempts: number;
  leaseOwner: string | null;
  leaseUntil: number | null;
  nextAttemptAt: number;
}

export function createJob(id: string, conversationKey: string, now: number): MailJob {
  return {
    id,
    conversationKey,
    state: 'pending',
    attempts: 0,
    leaseOwner: null,
    leaseUntil: null,
    nextAttemptAt: now,
  };
}

export function claimJob(job: MailJob, workerId: string, now: number, leaseMs: number): MailJob {
  const expiredLease = job.state === 'processing' && job.leaseUntil !== null && job.leaseUntil <= now;
  const duePending = job.state === 'pending' && job.nextAttemptAt <= now;
  if (!expiredLease && !duePending) {
    throw new Error('job is not claimable');
  }
  return {
    ...job,
    state: 'processing',
    attempts: job.attempts + 1,
    leaseOwner: workerId,
    leaseUntil: now + leaseMs,
  };
}

function assertLease(job: MailJob, workerId: string, now: number): void {
  if (job.state !== 'processing' || job.leaseOwner !== workerId || job.leaseUntil === null || job.leaseUntil <= now) {
    throw new Error('worker does not own a live lease');
  }
}

export function completeJob(job: MailJob, workerId: string, now: number): MailJob {
  assertLease(job, workerId, now);
  return { ...job, state: 'completed', leaseOwner: null, leaseUntil: null };
}

export function failJob(
  job: MailJob,
  workerId: string,
  now: number,
  retryDelaysMs: readonly number[],
): MailJob {
  assertLease(job, workerId, now);
  const retryDelay = retryDelaysMs[job.attempts - 1];
  if (retryDelay === undefined) {
    return { ...job, state: 'failed', leaseOwner: null, leaseUntil: null };
  }
  return {
    ...job,
    state: 'pending',
    leaseOwner: null,
    leaseUntil: null,
    nextAttemptAt: now + retryDelay,
  };
}

