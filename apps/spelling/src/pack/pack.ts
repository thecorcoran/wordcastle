import type { Item, LearningPack, Exercise } from '@word-castle/core';
import { FIRST_100_META, type WordMeta } from './fry/first100.js';
import { FRY_SENTENCES } from './fry/sentences.js';
import { FRY_STAGED } from './fry/staged.js';

export interface WordItem extends Item {
  meta: WordMeta & Record<string, unknown>;
}

export interface CustomWordStoreData {
  wordEdits?: Record<string, Partial<WordMeta>>;
  customWords?: Array<{ id: string; word: string; sentence: string; sounds?: WordMeta['sounds']; heartIndexes?: number[] }>;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Builds the Fry items in reading-path order: stage 2 (first words) → 3 (blends and digraphs)
 * → 4 (vowel patterns) → 5 (longer words), each stage in Fry frequency order, in rooms of 25.
 * Item ids keep each word's original Fry rank, so saved progress stays attached to the same word.
 */
export function buildFryItems(): WordItem[] {
  const curated = new Map(FIRST_100_META.map((m) => [m.word.toLowerCase(), m]));
  const items: WordItem[] = [];
  const roomCount: Record<number, number> = {};
  const inStage: Record<number, number> = {};

  FRY_STAGED.forEach(([rank, word, stage, heart, sounds, heartIndexes], idx) => {
    const n = inStage[stage] ?? 0;
    inStage[stage] = n + 1;
    const room = Math.floor(n / 25) + 1;
    roomCount[stage] = room;
    const slug = word.toLowerCase().replace(/[^a-z0-9']/g, '');
    const fromFirst100 = curated.get(word.toLowerCase());
    const meta: WordMeta = fromFirst100
      ? { ...fromFirst100 }
      : {
          word,
          sentence: FRY_SENTENCES[word] ?? `Can you spell the word ${word}?`,
          sounds: sounds.map(([g, p]) => ({ g, p })),
          heartIndexes,
          ttsText: word,
          needsReview: true,
        };
    items.push({
      id: `fry:${String(rank).padStart(4, '0')}:${slug}`,
      groupId: `stage-${stage}-room-${pad2(room)}`,
      superGroupId: `stage-${stage}`,
      order: idx,
      meta: { ...meta, fryRank: rank, stage, isHeartWord: heart === 1 },
    });
  });
  return items;
}

export const FRY_BASE_ITEMS: WordItem[] = buildFryItems();

export function applyCustomWordData(
  baseItems: WordItem[],
  customData?: CustomWordStoreData,
): WordItem[] {
  const edits = customData?.wordEdits ?? {};
  const result = baseItems.map((it) => {
    const patch = edits[it.id];
    if (!patch) return it;
    return {
      ...it,
      meta: {
        ...it.meta,
        ...patch,
      },
    };
  });

  const customWords = customData?.customWords ?? [];
  customWords.forEach((cw, idx) => {
    result.push({
      id: cw.id,
      groupId: 'family-words',
      superGroupId: 'stage-2',
      order: baseItems.length + idx,
      meta: {
        word: cw.word,
        sentence: cw.sentence,
        sounds: cw.sounds ?? cw.word.split('').map((c) => ({ g: c, p: c.toLowerCase() })),
        heartIndexes: cw.heartIndexes ?? [],
        ttsText: cw.word,
        needsReview: false,
      },
    });
  });

  return result;
}

export function createSpellingPack(
  exercise: Exercise,
  customData?: CustomWordStoreData,
  extraPacks: WordItem[][] = [],
): LearningPack {
  const fryWithEdits = applyCustomWordData(FRY_BASE_ITEMS, customData);
  const items: WordItem[] = [...fryWithEdits, ...extraPacks.flat()];

  const groupsInOrder: string[] = [];
  const seenGroups = new Set<string>();
  for (const it of items) {
    if (!seenGroups.has(it.groupId)) {
      seenGroups.add(it.groupId);
      groupsInOrder.push(it.groupId);
    }
  }

  return {
    id: 'word-castle-spelling',
    title: 'Word Castle',
    items,
    unlockPolicy: {
      groupsInOrder,
      threshold: 0.8,
    },
    speedPolicy: { kind: 'none' },
    newPerSessionDefault: 4,
    sessionMinutesDefault: 10,
    exercise,
    placementSampler: (allItems) => {
      const sampled: Item[] = [];
      for (const gid of groupsInOrder) {
        if (gid === 'family-words') continue;
        const inGroup = allItems.filter((it) => it.groupId === gid);
        // Sample 3 items spread across the room (rooms hold up to 25 words)
        const last = inGroup.length - 1;
        for (const i of new Set([0, Math.floor(last / 2), last])) {
          if (inGroup[i]) sampled.push(inGroup[i]);
        }
      }
      return sampled;
    },
    areConflicting: (a, b) => {
      const metaA = a.meta as unknown as WordMeta;
      const metaB = b.meta as unknown as WordMeta;
      const wordA = metaA.word.toLowerCase();
      const wordB = metaB.word.toLowerCase();
      if (metaA.homophones?.some((h) => h.toLowerCase() === wordB)) return true;
      if (metaB.homophones?.some((h) => h.toLowerCase() === wordA)) return true;
      return false;
    },
  };
}
