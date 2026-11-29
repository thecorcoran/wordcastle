import { STAGE_NAMES } from '../pack/fry/staged.js';

/** The four reading-path stages Word Castle covers, in order. */
export const STAGES = [2, 3, 4, 5].map((n) => ({
  superGroupId: `stage-${n}`,
  number: n,
  name: STAGE_NAMES[n] ?? `Stage ${n}`,
}));

export function getStageInfo(superGroupId: string) {
  return STAGES.find((s) => s.superGroupId === superGroupId);
}

export function getRoomName(groupId: string): string {
  if (groupId === 'family-words') return 'Family Words';
  const m = /^stage-(\d)-room-(\d+)$/.exec(groupId);
  if (!m) return groupId;
  return `Stage ${m[1]} · ${STAGE_NAMES[Number(m[1])] ?? ''} · Row ${Number(m[2])}`;
}
