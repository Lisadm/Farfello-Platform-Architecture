function manifestFingerprint(manifest) {
  return JSON.stringify([
    manifest.releaseId,
    manifest.profile,
    manifest.sourceHash,
    manifest.parentReleaseId,
  ]);
}

export class GuardedReleaseController {
  active = new Map();
  previous = new Map();
  immutableCatalog = new Map();
  #locked = false;

  deploy(manifest, hooks) {
    if (this.#locked) throw new Error('another deployment holds the release lock');
    if (!/^[a-f0-9]{64}$/.test(manifest.sourceHash)) throw new Error('source hash must be a SHA-256 digest');

    const fingerprint = manifestFingerprint(manifest);
    const existingFingerprint = this.immutableCatalog.get(manifest.releaseId);
    if (existingFingerprint && existingFingerprint !== fingerprint) {
      throw new Error('immutable release id collision');
    }

    const current = this.active.get(manifest.profile) ?? null;
    if (current?.releaseId === manifest.releaseId && existingFingerprint === fingerprint) {
      return this.result('unchanged', manifest.profile);
    }
    if ((current?.releaseId ?? null) !== manifest.parentReleaseId) {
      throw new Error('stale production parent');
    }

    this.#locked = true;
    try {
      this.immutableCatalog.set(manifest.releaseId, fingerprint);
      if (!hooks.candidateHealth(manifest)) {
        throw new Error('candidate health check failed');
      }

      if (current) this.previous.set(manifest.profile, current);
      this.active.set(manifest.profile, manifest);

      if (!hooks.postActivationHealth(manifest)) {
        if (current) this.active.set(manifest.profile, current);
        else this.active.delete(manifest.profile);
        return this.result('rolled_back', manifest.profile);
      }
      return this.result('activated', manifest.profile);
    } finally {
      this.#locked = false;
    }
  }

  result(status, profile) {
    return {
      status,
      activeReleaseId: this.active.get(profile)?.releaseId ?? null,
      previousReleaseId: this.previous.get(profile)?.releaseId ?? null,
    };
  }
}
