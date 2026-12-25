import { assetViewerManager } from '#lib/managers/asset-viewer-manager.svelte.ts';
import { Route } from '#lib/route.ts';
import { loadSharedLink } from '#lib/utils/shared-links.ts';
import { factory } from '#test/unit/factories.ts';
import { test } from '#test/unit/fixtures.ts';
import { SharedLinkType, type AssetResponseDto } from '@immich/sdk';
import { expect } from 'vitest';
import SharedLinkPage from './SharedLinkPage.svelte';

test('guest opens a photo of an album link that hides metadata', async ({ data, api, router, render, settle }) => {
  const asset = factory.asset({ fileCreatedAt: '2025-06-02T12:00:00.000Z' });
  data.addAssets(asset);
  const album = factory.album();
  data.addAlbums(album).addToAlbum(album.id, [asset]);
  const link = factory.sharedLink({ type: SharedLinkType.Album, album, showMetadata: false });
  data.addSharedLinks(link);
  const { id, type, thumbhash, localDateTime, duration, width, height } = asset;
  const sanitized = { id, type, thumbhash, localDateTime, duration, width, height, hasMetadata: false };
  api.on({ getAssetInfo: () => ({ json: sanitized as AssetResponseDto }) });

  await router.goto(Route.viewSharedLink(link), { key: link.key });
  await render(SharedLinkPage as never, loadSharedLink as never);
  await settle();

  await assetViewerManager.setAssetId(asset.id);
  await settle();

  await expect.poll(() => document.querySelector('#immich-asset-viewer'), { timeout: 12_000 }).not.toBeNull();
});
