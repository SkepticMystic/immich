import { Kysely } from 'kysely';
import { AssetVisibility } from 'src/enum.js';
import { LoggingRepository } from 'src/repositories/logging.repository.js';
import { MapRepository } from 'src/repositories/map.repository.js';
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
  return {
    ctx,
    sut: new MapRepository(
      undefined as never,
      undefined as never,
      ctx.getMock(LoggingRepository),
      defaultDatabase as never,
    ),
  };
};

beforeAll(async () => {
  defaultDatabase = await getKyselyDB();
});

describe(MapRepository.name, () => {
  describe('getMapMarkers', () => {
    it('should return own assets and assets in the given albums once', async () => {
      const { ctx, sut } = setup();
      const { user } = await ctx.newUser();
      const { user: otherUser } = await ctx.newUser();
      const newAsset = async (dto: Parameters<typeof ctx.newAsset>[0]) => {
        const { asset } = await ctx.newAsset(dto);
        await ctx.newExif({ assetId: asset.id, latitude: 1, longitude: 2 });
        return asset;
      };

      const own = await newAsset({ ownerId: user.id });
      const ownInAlbum = await newAsset({ ownerId: user.id });
      const shared = await newAsset({ ownerId: otherUser.id });
      const sharedArchived = await newAsset({ ownerId: otherUser.id, visibility: AssetVisibility.Archive });
      const sharedTrashed = await newAsset({ ownerId: otherUser.id, deletedAt: new Date() });
      await newAsset({ ownerId: otherUser.id });
      const { asset: withoutLocation } = await ctx.newAsset({ ownerId: otherUser.id });
      const assetIds = [ownInAlbum, shared, sharedArchived, sharedTrashed, withoutLocation].map(({ id }) => id);
      const { album: album1 } = await ctx.newAlbum({ ownerId: otherUser.id }, assetIds);
      const { album: album2 } = await ctx.newAlbum({ ownerId: otherUser.id }, assetIds);

      const getIds = async (albumIds: string[], options = {}) => {
        const markers = await sut.getMapMarkers(user.id, [user.id], albumIds, options);
        return markers.map(({ id }) => id).toSorted();
      };

      await expect(getIds([])).resolves.toEqual([own.id, ownInAlbum.id].toSorted());
      await expect(getIds([album1.id, album2.id])).resolves.toEqual([own.id, ownInAlbum.id, shared.id].toSorted());
      await expect(getIds([album1.id], { isArchived: true })).resolves.toEqual(
        [own.id, ownInAlbum.id, shared.id].toSorted(),
      );
    });
  });
});
