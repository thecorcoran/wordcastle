import { btn, clearEl, h, type Item, type ProgressHandlers, type ProgressView, type Theme } from '@word-castle/core';
import type { WordMeta } from '../pack/fry/first100.js';
import { getStoneStageLabel, type StoneStage } from './stones.js';
import { STAGES } from './wings.js';

/**
 * A deliberately simple theme, in the spirit of Fact Garden: each word is one stone in a wall,
 * colored by how well it is known. One grid on the home screen, one wall per stage in My Castle.
 * No badges, streaks, or levels to click through.
 */
export interface CastleViewState {
  stage?: string;
}

function stoneStage(entry: ProgressView['items'][number]): StoneStage {
  return entry.state ? entry.state.box : 'unseen';
}

/** The stage a child is working in: the first with words not yet "Polished" (box 4+). */
export function currentStageId(view: ProgressView): string {
  for (const s of STAGES) {
    const sg = view.superGroups.find((g) => g.superGroupId === s.superGroupId);
    if (!sg) continue;
    const strong = (sg.byBox[4] ?? 0) + (sg.byBox[5] ?? 0);
    if (strong < sg.total) return s.superGroupId;
  }
  return STAGES[STAGES.length - 1]!.superGroupId;
}

function stageEntries(view: ProgressView, stageId: string) {
  return view.items
    .filter((e) => e.item.superGroupId === stageId)
    .sort((a, b) => a.item.order - b.item.order);
}

export function createCastleTheme(navState: CastleViewState = {}): Theme {
  return {
    id: 'castle',

    renderHomePreview(root: HTMLElement, view: ProgressView) {
      clearEl(root);
      const stageId = currentStageId(view);
      const info = STAGES.find((s) => s.superGroupId === stageId)!;
      const entries = stageEntries(view, stageId);
      const started = entries.filter((e) => e.state).length;
      const grid = h('div', {
        className: 'wc-mini-wall',
        attrs: { role: 'img', 'aria-label': `Stage ${info.number}: ${started} of ${entries.length} words started` },
      });
      for (const e of entries) {
        grid.appendChild(h('span', { className: `wc-mini-stone s-${stoneStage(e)}` }));
      }
      root.appendChild(
        h(
          'div',
          { className: 'wc-mini-wrap' },
          grid,
          h(
            'p',
            { className: 'wc-muted', style: { margin: '0.5rem 0 0' } },
            `Stage ${info.number} · ${info.name} · ${started} of ${entries.length} words started`,
          ),
        ),
      );
    },

    renderProgress(root: HTMLElement, view: ProgressView, handlers: ProgressHandlers) {
      const draw = () => {
        clearEl(root);
        const stageId = navState.stage ?? currentStageId(view);
        navState.stage = stageId;

        const tabs = h(
          'div',
          { className: 'wc-row-actions wc-stage-tabs', attrs: { role: 'tablist' } },
          ...STAGES.map((s) => {
            const sg = view.superGroups.find((g) => g.superGroupId === s.superGroupId);
            const known = (sg?.byBox[4] ?? 0) + (sg?.byBox[5] ?? 0);
            return btn(
              `Stage ${s.number} · ${known}/${sg?.total ?? 0}`,
              () => {
                navState.stage = s.superGroupId;
                handlers.onSelectSuperGroup?.(s.superGroupId);
                draw();
              },
              s.superGroupId === stageId ? 'primary' : 'secondary',
              { attrs: { role: 'tab', 'aria-selected': String(s.superGroupId === stageId) } },
            );
          }),
        );

        const info = STAGES.find((s) => s.superGroupId === stageId)!;
        const wall = h('div', { className: 'wc-stone-wall' });
        for (const entry of stageEntries(view, stageId)) {
          const meta = entry.item.meta as unknown as WordMeta & { isHeartWord?: boolean };
          const stage = stoneStage(entry);
          const label = getStoneStageLabel(stage);
          wall.appendChild(
            h(
              'button',
              {
                type: 'button',
                className: `wc-stone-btn s-${stage}`,
                title: entry.state ? `${meta.word} (${label})` : 'Not started yet',
                attrs: { 'aria-label': entry.state ? `${meta.word}, ${label}` : 'Not started yet' },
                onClick: () => handlers.onSelectItem?.(entry.item),
              },
              entry.state ? meta.word : '·',
              meta.isHeartWord && entry.state ? h('span', { className: 'wc-stone-heart', attrs: { 'aria-hidden': 'true' } }, '♥') : null,
            ),
          );
        }

        const legend = h(
          'div',
          { className: 'wc-legend' },
          ...(['unseen', 0, 1, 2, 3, 4, 5] as StoneStage[]).map((st) =>
            h('span', null, h('i', { className: `wc-mini-stone s-${st}` }), getStoneStageLabel(st)),
          ),
          h('span', null, h('b', { className: 'wc-stone-heart' }, '♥'), 'heart word'),
        );

        root.appendChild(tabs);
        root.appendChild(h('h2', { style: { margin: '1rem 0 0.5rem' } }, `Stage ${info.number}: ${info.name}`));
        root.appendChild(wall);
        root.appendChild(legend);
      };
      draw();
    },

    onItemAdvance(_item: Item, _from: number, to: number, root: HTMLElement) {
      root.classList.remove('wc-stone-settle', 'wc-stone-crown');
      void root.offsetWidth;
      root.classList.add(to === 5 ? 'wc-stone-crown' : 'wc-stone-settle');
    },
  };
}
