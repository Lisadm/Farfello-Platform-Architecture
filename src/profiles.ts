export type ProfileId = 'operations' | 'support';
export type Capability = 'mail' | 'registry' | 'analytics' | 'messenger';

export interface ApplicationProfile {
  readonly id: ProfileId;
  readonly displayName: string;
  readonly capabilities: readonly Capability[];
  readonly defaultCapability: Capability;
  readonly navigation: readonly Capability[];
}

const PROFILES: Readonly<Record<ProfileId, ApplicationProfile>> = Object.freeze({
  operations: Object.freeze<ApplicationProfile>({
    id: 'operations',
    displayName: 'Operations Workspace',
    capabilities: Object.freeze(['registry', 'analytics', 'messenger', 'mail']),
    defaultCapability: 'registry',
    navigation: Object.freeze(['registry', 'analytics', 'messenger', 'mail']),
  }),
  support: Object.freeze<ApplicationProfile>({
    id: 'support',
    displayName: 'Support Workspace',
    capabilities: Object.freeze(['mail']),
    defaultCapability: 'mail',
    navigation: Object.freeze(['mail']),
  }),
});

const FORBIDDEN_PROFILE_KEYS = /secret|password|token|credential|database|host|port|url/i;

export function bindProfileAtBuildTime(profileId: ProfileId): ApplicationProfile {
  const profile = PROFILES[profileId];
  assertProfileContract(profile);
  return profile;
}

export function assertProfileContract(profile: ApplicationProfile): void {
  if (!profile.capabilities.includes(profile.defaultCapability)) {
    throw new Error('default capability must be enabled');
  }
  for (const item of profile.navigation) {
    if (!profile.capabilities.includes(item)) {
      throw new Error(`navigation capability is not enabled: ${item}`);
    }
  }
  for (const key of Object.keys(profile)) {
    if (FORBIDDEN_PROFILE_KEYS.test(key)) {
      throw new Error(`technical or secret-bearing key is forbidden in profiles: ${key}`);
    }
  }
}

export function buildArtifactPlan(profileId: ProfileId) {
  const otherProfile: ProfileId = profileId === 'operations' ? 'support' : 'operations';
  return Object.freeze({
    profile: bindProfileAtBuildTime(profileId),
    applicationRoot: `apps/${profileId}-web`,
    sharedPackage: 'packages/mail-contracts',
    includedRuntime: `apps/${profileId}-web/runtime`,
    excludedRuntime: `apps/${otherProfile}-web/runtime`,
    selectionMode: 'build-time-only' as const,
  });
}

