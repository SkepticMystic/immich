import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await sql`DROP INDEX "stack_primaryAssetId_idx";`.execute(db);
  await sql`DROP INDEX "album_asset_albumId_idx";`.execute(db);
  await sql`DROP INDEX "asset_file_assetId_idx";`.execute(db);
  await sql`DROP INDEX "memory_asset_memoriesId_idx";`.execute(db);
  await sql`DROP INDEX "tag_asset_assetId_idx";`.execute(db);
  await sql`DROP INDEX "tag_asset_assetId_tagId_idx";`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`CREATE INDEX "tag_asset_assetId_idx" ON "tag_asset" ("assetId");`.execute(db);
  await sql`CREATE INDEX "tag_asset_assetId_tagId_idx" ON "tag_asset" ("assetId", "tagId");`.execute(db);
  await sql`CREATE INDEX "album_asset_albumId_idx" ON "album_asset" ("albumId");`.execute(db);
  await sql`CREATE INDEX "memory_asset_memoriesId_idx" ON "memory_asset" ("memoriesId");`.execute(db);
  await sql`CREATE INDEX "stack_primaryAssetId_idx" ON "stack" ("primaryAssetId");`.execute(db);
  await sql`CREATE INDEX "asset_file_assetId_idx" ON "asset_file" ("assetId");`.execute(db);
}
