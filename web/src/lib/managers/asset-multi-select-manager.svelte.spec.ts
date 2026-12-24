import { AssetMultiSelectManager } from '#lib/managers/asset-multi-select-manager.svelte.ts';
import { authManager } from '#lib/managers/auth-manager.svelte.ts';
import { queryClient } from '#lib/queries/client.ts';
import { factory } from '#test/unit/factories.ts';
import { AssetVisibility } from '@immich/sdk';
import { flushSync } from 'svelte';

describe('AssetMultiSelectManager', () => {
  let sut: AssetMultiSelectManager;

  beforeEach(() => {
    sut = new AssetMultiSelectManager();
  });

  it('calculates derived values from selection', () => {
    sut.selectAsset(factory.timelineAsset({ isFavorite: true, visibility: AssetVisibility.Archive, isTrashed: true }));
    sut.selectAsset(
      factory.timelineAsset({ isFavorite: true, visibility: AssetVisibility.Timeline, isTrashed: false }),
    );

    expect(sut.selectionActive).toBe(true);
    expect(sut.isAllTrashed).toBe(false);
    expect(sut.isAllArchived).toBe(false);
    expect(sut.isAllFavorite).toBe(true);
  });

  it('tracks which assets are candidates', () => {
    const [asset1, asset2] = factory.many(2, () => factory.timelineAsset());
    const candidates: boolean[] = [];

    const cleanup = $effect.root(() => {
      $effect(() => void candidates.push(sut.hasSelectionCandidate(asset2.id)));
    });
    flushSync();
    sut.setAssetSelectionCandidates([asset1, asset2]);
    flushSync();
    sut.clearCandidates();
    flushSync();
    cleanup();

    expect(candidates).toEqual([false, true, false]);
  });

  it('updates isAllUserOwned when the active user changes', () => {
    const [user1, user2] = factory.many(2, () => factory.user());
    sut.selectAsset(factory.timelineAsset({ ownerId: user1.id }));

    const cleanup = $effect.root(() => {
      expect(sut.isAllUserOwned).toBe(false);

      authManager.setUser(user1);
      authManager.setPreferences(factory.preferences());
      expect(sut.isAllUserOwned).toBe(true);

      authManager.setUser(user2);
      expect(sut.isAllUserOwned).toBe(false);
    });

    cleanup();
    queryClient.clear();
  });
});
