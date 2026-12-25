import { AssetMultiSelectManager } from '#lib/managers/asset-multi-select-manager.svelte.ts';
import type { TimelineManager } from '#lib/managers/timeline-manager/timeline-manager.svelte.ts';
import { selectAllAssets } from '#lib/utils/asset-utils.ts';
import { factory } from '#test/unit/factories.ts';

describe('selectAllAssets', () => {
  const createTimeline = (monthCount: number, onLoad?: (index: number) => void) => {
    const months = Array.from({ length: monthCount }, (_, index) => {
      const assets = [factory.timelineAsset(), factory.timelineAsset()];
      return {
        yearMonth: index,
        isLoaded: false,
        assetsCount: assets.length,
        timelineDays: [{ groupTitle: `day ${index}` }],
        assetsIterator: () => assets.values(),
      };
    });
    const loadTimelineMonth = (index: number) => {
      onLoad?.(index);
      return Promise.resolve();
    };
    return { months, manager: { months, loadTimelineMonth } as unknown as TimelineManager };
  };

  it('selects every asset and day with few updates of the selection', async () => {
    const selection = new AssetMultiSelectManager();
    const { months, manager } = createTimeline(100);
    const counts: number[] = [];
    const cleanup = $effect.root(() => {
      $effect(() => void counts.push(selection.assets.length));
    });

    await selectAllAssets(manager, selection);
    await Promise.resolve();
    cleanup();

    const ids = months.flatMap((month) => [...month.assetsIterator()].map(({ id }) => id));
    expect(selection.assets.map(({ id }) => id)).toEqual(ids);
    expect(selection.selectedGroup.size).toBe(100);
    expect(selection.selectAll).toBe(true);
    expect(counts.length).toBeLessThan(12);
  });

  it('selects nothing when cancelled', async () => {
    const selection = new AssetMultiSelectManager();
    const { manager } = createTimeline(10, (index) => {
      if (index === 6) {
        selection.clear();
      }
    });

    await selectAllAssets(manager, selection);

    expect(selection.assets).toEqual([]);
    expect(selection.selectAll).toBe(false);
  });

  it('keeps the loaded months when a later month fails', async () => {
    const selection = new AssetMultiSelectManager();
    const { manager } = createTimeline(10, (index) => {
      if (index === 6) {
        throw new Error('offline');
      }
    });

    await selectAllAssets(manager, selection);

    expect(selection.assets).toHaveLength(12);
    expect(selection.selectAll).toBe(false);
  });
});
