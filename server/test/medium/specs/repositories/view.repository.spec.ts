import { Kysely } from 'kysely';
import { LoggingRepository } from 'src/repositories/logging.repository.js';
import { ViewRepository } from 'src/repositories/view-repository.js';
import { DB } from 'src/schema/index.js';
import { BaseService } from 'src/services/base.service.js';
import { newMediumService } from 'test/medium.factory.js';
import { getKyselyDB } from 'test/utils.js';

let defaultDatabase: Kysely<DB>;

// eslint-disable-next-line unicorn/no-unnecessary-parameters
const setup = (db?: Kysely<DB>) => {
  const { ctx } = newMediumService(BaseService, {
    database: db || defaultDatabase,
    real: [],
    mock: [LoggingRepository],
  });
  return { ctx, sut: ctx.get(ViewRepository) };
};

beforeAll(async () => {
  defaultDatabase = await getKyselyDB();
});

describe(ViewRepository.name, () => {
  describe('getUniqueOriginalPaths', () => {
    it('should return every folder once without the file name', async () => {
      const { ctx, sut } = setup();
      const { user } = await ctx.newUser();
      for (const originalPath of [
        '/photos/2020/1.jpg',
        '/photos/2020/2.jpg',
        '/photos/new\nline/ünï 日本/3.jpg',
        '/photos/4.jpg',
        '/5.jpg',
      ]) {
        await ctx.newAsset({ ownerId: user.id, originalPath });
      }

      const paths = await sut.getUniqueOriginalPaths(user.id);

      expect(paths.toSorted()).toEqual(['', '/photos', '/photos/2020', '/photos/new\nline/ünï 日本']);
    });
  });

  describe('getAssetsByOriginalPath', () => {
    it('should only return assets directly in the folder', async () => {
      const { ctx, sut } = setup();
      const { user } = await ctx.newUser();
      const { asset } = await ctx.newAsset({ ownerId: user.id, originalPath: '/photos/a_b/1.jpg' });
      await ctx.newAsset({ ownerId: user.id, originalPath: '/photos/a_b/sub/2.jpg' });
      await ctx.newAsset({ ownerId: user.id, originalPath: '/photos/a-b/3.jpg' });
      await ctx.newAsset({ ownerId: user.id, originalPath: '/backup/photos/a_b/4.jpg' });
      const { asset: rootAsset } = await ctx.newAsset({ ownerId: user.id, originalPath: '/5.jpg' });

      const getIds = async (path: string) => {
        const assets = await sut.getAssetsByOriginalPath(user.id, path);
        return assets.map(({ id }) => id);
      };

      for (const path of ['/photos/a_b', '/photos/a_b/', 'photos/a_b']) {
        await expect(getIds(path)).resolves.toEqual([asset.id]);
      }
      await expect(getIds('/')).resolves.toEqual([rootAsset.id]);
    });
  });
});
