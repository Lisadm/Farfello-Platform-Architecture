export interface VerificationEvidence {
  readonly sourceHash: string;
  readonly nodeVersion: string;
  readonly platform: string;
  readonly architecture: string;
  readonly outputDigests: Readonly<Record<string, string>>;
  readonly createdAt: number;
}

export interface VerificationContext {
  readonly sourceHash: string;
  readonly nodeVersion: string;
  readonly platform: string;
  readonly architecture: string;
  readonly outputDigests: Readonly<Record<string, string>>;
  readonly dirty: boolean;
  readonly now: number;
}

export function canReuseVerification(
  evidence: VerificationEvidence,
  context: VerificationContext,
  ttlMs: number,
): boolean {
  if (context.dirty || context.now - evidence.createdAt > ttlMs) return false;
  if (
    evidence.sourceHash !== context.sourceHash ||
    evidence.nodeVersion !== context.nodeVersion ||
    evidence.platform !== context.platform ||
    evidence.architecture !== context.architecture
  ) {
    return false;
  }
  const expected = Object.entries(evidence.outputDigests).sort();
  const actual = Object.entries(context.outputDigests).sort();
  return JSON.stringify(expected) === JSON.stringify(actual);
}

