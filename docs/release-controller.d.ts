import type { ProfileId } from '../src/profiles.ts';

export interface ReleaseManifest {
  readonly releaseId: string;
  readonly profile: ProfileId;
  readonly sourceHash: string;
  readonly parentReleaseId: string | null;
}

export interface ReleaseHooks {
  candidateHealth(manifest: ReleaseManifest): boolean;
  postActivationHealth(manifest: ReleaseManifest): boolean;
}

export interface ReleaseResult {
  readonly status: 'activated' | 'unchanged' | 'rolled_back';
  readonly activeReleaseId: string | null;
  readonly previousReleaseId: string | null;
}

export declare class GuardedReleaseController {
  readonly active: Map<ProfileId, ReleaseManifest>;
  readonly previous: Map<ProfileId, ReleaseManifest>;
  readonly immutableCatalog: Map<string, string>;
  deploy(manifest: ReleaseManifest, hooks: ReleaseHooks): ReleaseResult;
}
