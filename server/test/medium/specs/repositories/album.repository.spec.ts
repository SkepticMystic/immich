import { Kysely } from 'kysely';
import { AlbumRepository } from 'src/repositories/album.repository.js';
import { LoggingRepository } from 'src/repositories/logging.repository.js';
import { DB } from 'src/schema/index.js';
import { BaseService } from 'src/services/base.service.js';
import { newMediumService } from 'test/medium.factory.js';
import { getKyselyDB } from 'test/utils.js';

let defaultDatabase: Kysely<DB>;

const setup = () => {
  const { ctx } = newMediumService(BaseService, {
    database: defaultDatabase,
    real: [],
    mock: [LoggingRepository],
  });
  return { ctx, sut: ctx.get(AlbumRepository) };
};

const newAlbumWithTrashedThumbnail = async (ctx: ReturnType<typeof setup>['ctx']) => {
  const { user } = await ctx.newUser();
  const { asset: thumbnail } = await ctx.newAsset({ ownerId: user.id, deletedAt: new Date() });
  const { asset: newest } = await ctx.newAsset({ ownerId: user.id, fileCreatedAt: new Date('2020-01-02') });
  const { asset: oldest } = await ctx.newAsset({ ownerId: user.id, fileCreatedAt: new Date('2020-01-01') });
  const { album } = await ctx.newAlbum({ ownerId: user.id, albumThumbnailAssetId: thumbnail.id }, [
    thumbnail.id,
    newest.id,
    oldest.id,
  ]);
  return { user, album, thumbnail, newest };
};

beforeAll(async () => {
  defaultDatabase = await getKyselyDB();
});

describe(AlbumRepository.name, () => {
  describe('getUserIds', () => {
    it('should return the owner and shared users of the album', async () => {
      const { ctx, sut } = setup();
      const { album, owner, sharedWith } = await ctx.newSharedAlbum();
      await ctx.newSharedAlbum();

      const userIds = await sut.getUserIds(album.id);

      expect(userIds.toSorted()).toEqual([owner.id, sharedWith.id].toSorted());
    });

    it('should return no users for a deleted album', async () => {
      const { ctx, sut } = setup();
      const { album, owner } = await ctx.newSharedAlbum();
      await sut.softDeleteAll(owner.id);

      const userIds = await sut.getUserIds(album.id);

      expect(userIds).toEqual([]);
    });
  });

  describe('updateThumbnails', () => {
    it('should replace a trashed thumbnail with the newest asset', async () => {
      const { ctx, sut } = setup();
      const { user, album, newest } = await newAlbumWithTrashedThumbnail(ctx);

      await sut.updateThumbnails();

      await expect(sut.getById(album.id, user.id)).resolves.toMatchObject({ albumThumbnailAssetId: newest.id });
    });

    it('should only update the given album', async () => {
      const { ctx, sut } = setup();
      const first = await newAlbumWithTrashedThumbnail(ctx);
      const second = await newAlbumWithTrashedThumbnail(ctx);

      await expect(sut.updateThumbnails(first.album.id)).resolves.toBe(1);

      await expect(sut.getById(first.album.id)).resolves.toMatchObject({ albumThumbnailAssetId: first.newest.id });
      await expect(sut.getById(second.album.id)).resolves.toMatchObject({ albumThumbnailAssetId: second.thumbnail.id });
    });

    it('should remove the thumbnail of an album without assets and keep a valid one', async () => {
      const { ctx, sut } = setup();
      const { user } = await ctx.newUser();
      const { asset } = await ctx.newAsset({ ownerId: user.id });
      const { asset: newer } = await ctx.newAsset({ ownerId: user.id, fileCreatedAt: new Date('2100-01-01') });
      const { album: empty } = await ctx.newAlbum({ ownerId: user.id, albumThumbnailAssetId: asset.id });
      const { album: valid } = await ctx.newAlbum({ ownerId: user.id, albumThumbnailAssetId: asset.id }, [
        asset.id,
        newer.id,
      ]);

      await sut.updateThumbnails();

      await expect(sut.getById(empty.id)).resolves.toMatchObject({ albumThumbnailAssetId: null });
      await expect(sut.getById(valid.id)).resolves.toMatchObject({ albumThumbnailAssetId: asset.id });
    });
  });
});
