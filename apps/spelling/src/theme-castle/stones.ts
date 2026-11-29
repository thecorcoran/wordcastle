import type { BoxLevel } from '@word-castle/core';

export type StoneStage = BoxLevel | 'unseen';

export function getStoneStageLabel(stage: StoneStage): string {
  switch (stage) {
    case 'unseen':
      return 'Plan';
    case 0:
      return 'Quarried';
    case 1:
      return 'Chiseled';
    case 2:
      return 'Laid';
    case 3:
      return 'Mortared';
    case 4:
      return 'Polished';
    case 5:
      return 'Crowned';
  }
}
