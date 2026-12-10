import { GuardedReleaseController } from './release-controller.js';

export const products = [
  { id: 'operations', label: 'Operations', description: 'Почта, реестр, аналитика', prefix: 'OPS' },
  { id: 'support', label: 'Support', description: 'Поддержка и обработка почты', prefix: 'SUP' },
];

const healthyHooks = { candidateHealth: () => true, postActivationHealth: () => true };

function createManifest(product, buildNumber, parentReleaseId) {
  return {
    releaseId: `${product.prefix}-${String(buildNumber).padStart(2, '0')}`,
    profile: product.id,
    sourceHash: `${product.id === 'operations' ? 'a' : 'b'}${buildNumber.toString(16).padStart(63, '0')}`,
    parentReleaseId,
  };
}

export class ReleaseDemo {
  controller = new GuardedReleaseController();
  nextBuild = new Map();

  constructor() {
    for (const product of products) {
      this.controller.deploy(createManifest(product, 1, null), healthyHooks);
      this.nextBuild.set(product.id, 2);
    }
  }

  activeRelease(profileId) {
    return this.controller.active.get(profileId).releaseId;
  }

  candidate(profileId) {
    const product = products.find(({ id }) => id === profileId);
    return createManifest(product, this.nextBuild.get(profileId), this.activeRelease(profileId));
  }

  run(profileId, scenario) {
    const manifest = this.candidate(profileId);
    const stages = [{ name: 'Сборка готова', detail: manifest.releaseId }];
    this.nextBuild.set(profileId, this.nextBuild.get(profileId) + 1);
    const candidatePassed = scenario !== 'candidate_failed';
    const postActivationPassed = scenario !== 'post_activation_failed';

    try {
      const { status, activeReleaseId } = this.controller.deploy(manifest, {
        candidateHealth() {
          stages.push({
            name: 'Проверка кандидата',
            detail: candidatePassed ? 'Пройдена' : 'Обнаружен сбой',
            failed: !candidatePassed,
          });
          return candidatePassed;
        },
        postActivationHealth() {
          stages.push({ name: 'Версия активирована', detail: manifest.releaseId });
          stages.push({
            name: 'Проверка после активации',
            detail: postActivationPassed ? 'Пройдена' : 'Обнаружен сбой',
            failed: !postActivationPassed,
          });
          return postActivationPassed;
        },
      });

      if (status === 'rolled_back') {
        stages.push({ name: 'Откат завершён', detail: activeReleaseId });
      }
      return { status, activeReleaseId, stages, manifest };
    } catch (error) {
      if (error.message !== 'candidate health check failed') throw error;

      const activeReleaseId = this.activeRelease(profileId);
      stages.push({ name: 'Релиз остановлен', detail: `Активен ${activeReleaseId}` });
      return { status: 'blocked', activeReleaseId, stages, manifest };
    }
  }
}
