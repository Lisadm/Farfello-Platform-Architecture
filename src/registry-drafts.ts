export type RegistryRow = Readonly<{ revision: number; note: string }>;
export type RegistryDraft = Readonly<{ base: RegistryRow; note: string }>;

export type DraftSave =
  | Readonly<{ kind: 'saved' | 'unchanged'; row: RegistryRow }>
  | Readonly<{ kind: 'conflict'; current: RegistryRow; draft: RegistryDraft }>;

// A single synthetic row. In production, use an atomic compare-and-set in storage.
export class DemoRegistry {
  #row: RegistryRow;

  constructor(note: string) {
    this.#row = { revision: 1, note };
  }

  read(): RegistryRow {
    return { ...this.#row };
  }

  save(draft: RegistryDraft): DraftSave {
    const current = this.read();
    if (draft.base.revision !== current.revision || draft.base.note !== current.note) {
      return { kind: 'conflict', current, draft: { ...draft, base: { ...draft.base } } };
    }
    if (current.note === draft.note) return { kind: 'unchanged', row: current };

    this.#row = { revision: current.revision + 1, note: draft.note };
    return { kind: 'saved', row: this.read() };
  }
}

// Call only once the editor has shown both texts and a human has chosen a result.
// If another edit lands after review, save() still rejects it as stale.
export function resolveDraft(
  conflict: Extract<DraftSave, { kind: 'conflict' }>,
  reviewedNote: string,
): RegistryDraft {
  return { base: { ...conflict.current }, note: reviewedNote };
}
