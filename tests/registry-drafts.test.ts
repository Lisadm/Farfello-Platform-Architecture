import assert from 'node:assert/strict';
import test from 'node:test';
import { DemoRegistry, resolveDraft } from '../src/registry-drafts.ts';

test('a stale save keeps both the newer row and the typed draft available', () => {
  const registry = new DemoRegistry('Initial note');
  const base = registry.read();
  assert.equal(registry.save({ base, note: 'First edit' }).kind, 'saved');

  const stale = registry.save({ base, note: 'Second edit' });
  assert.equal(stale.kind, 'conflict');
  assert.deepEqual(stale.current, { revision: 2, note: 'First edit' });
  assert.deepEqual(stale.draft, { base, note: 'Second edit' });
  assert.deepEqual(registry.read(), stale.current);
});

test('only an explicitly reviewed draft becomes the next revision', () => {
  const registry = new DemoRegistry('Initial note');
  const base = registry.read();
  registry.save({ base, note: 'Sample checked' });
  const stale = registry.save({ base, note: 'Photo added' });
  assert.equal(stale.kind, 'conflict');
  const reviewed = resolveDraft(stale, 'Sample checked; photo added');
  assert.deepEqual(registry.save(reviewed), {
    kind: 'saved',
    row: { revision: 3, note: 'Sample checked; photo added' },
  });
});

test('saving a reviewed draft rechecks the version and never overwrites a third edit', () => {
  const registry = new DemoRegistry('Initial note');
  const base = registry.read();
  registry.save({ base, note: 'First edit' });
  const stale = registry.save({ base, note: 'Second edit' });
  assert.equal(stale.kind, 'conflict');

  const reviewed = resolveDraft(stale, 'Reviewed combined note');
  registry.save({ base: registry.read(), note: 'Third edit' });
  const changedDuringReview = registry.save(reviewed);
  assert.equal(changedDuringReview.kind, 'conflict');
  assert.equal(changedDuringReview.draft.note, 'Reviewed combined note');
  assert.equal(registry.read().note, 'Third edit');
});

test('unchanged text leaves the revision alone', () => {
  const registry = new DemoRegistry('Initial note');
  const base = registry.read();
  assert.deepEqual(registry.save({ base, note: base.note }), { kind: 'unchanged', row: base });
});
