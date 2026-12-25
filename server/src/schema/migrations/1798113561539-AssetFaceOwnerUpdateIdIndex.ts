import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await sql`CREATE INDEX "asset_face_ownerId_updateId_idx" ON "asset_face" ("ownerId", "updateId");`.execute(db);
  await sql`DROP INDEX "asset_face_updateId_idx";`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`CREATE INDEX "asset_face_updateId_idx" ON "asset_face" ("updateId");`.execute(db);
  await sql`DROP INDEX "asset_face_ownerId_updateId_idx";`.execute(db);
}
