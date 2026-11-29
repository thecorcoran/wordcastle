import { describe, expect, it } from 'vitest';
import { validateFryPack } from '../../scripts/validate-pack.js';
import { FRY_BASE_ITEMS, createSpellingPack } from './pack.js';

describe('Fry pack', () => {
  it('passes all validation checks (999 unique words in stage order, sentences, sounds, heartIndexes)', () => {
    const errors = validateFryPack();
    expect(errors).toEqual([]);
    expect(FRY_BASE_ITEMS).toHaveLength(999);
  });

  it('detects homophone conflicts between to/too/two and there/their', () => {
    const pack = createSpellingPack({
      present: async () => ({ itemId: '', correct: true, independent: true, latencyMs: 100 }),
      teach: async () => {},
      correct: async () => {},
    });
    const toItem = pack.items.find((i) => i.meta.word === 'to')!;
    const twoItem = pack.items.find((i) => i.meta.word === 'two')!;
    const catItem = pack.items.find((i) => i.meta.word === 'the')!;

    expect(pack.areConflicting?.(toItem, twoItem)).toBe(true);
    expect(pack.areConflicting?.(toItem, catItem)).toBe(false);
  });
});

describe('stage order', () => {
  it('starts with the first-words stage and keeps Fry-rank ids', () => {
    expect(FRY_BASE_ITEMS[0]!.superGroupId).toBe('stage-2');
    expect(FRY_BASE_ITEMS.at(-1)!.superGroupId).toBe('stage-5');
    const cat = FRY_BASE_ITEMS.find((i) => i.meta.word === 'cat')!;
    expect(cat.superGroupId).toBe('stage-2');
    const make = FRY_BASE_ITEMS.find((i) => i.meta.word === 'make')!;
    expect(make.superGroupId).toBe('stage-4');
    const the = FRY_BASE_ITEMS.find((i) => i.meta.word === 'the')!;
    expect(the.id).toBe('fry:0001:the');
  });
});
