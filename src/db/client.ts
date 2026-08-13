import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';
import { runMigrations } from './migrations/runner';
import { id as initialSchemaId, sql as initialSchemaSql } from './migrations/001_initial_schema';
import { id as expiresAtId, sql as expiresAtSql } from './migrations/002_add_expires_at_to_session';
import { id as intensityId, sql as intensitySql } from './migrations/003_add_intensity_to_commitment';
import { id as globalStreakId, sql as globalStreakSql } from './migrations/004_add_global_streak_table';

let initializedDb: ReturnType<typeof drizzle> | null = null;

export const db = new Proxy({} as any, {
  get(target, prop: string) {
    if (!initializedDb) {
      throw new Error('Database not initialized. Call initializeDatabase() first.');
    }
    return (initializedDb as any)[prop];
  },
}) as any;

export async function initializeDatabase() {
  if (initializedDb) return;

  const expoDb = openDatabaseSync('sinkron.db');
  expoDb.execSync('PRAGMA foreign_keys = ON;');
  initializedDb = drizzle(expoDb, { schema });

  await runMigrations([
    { id: initialSchemaId, sql: initialSchemaSql },
    { id: expiresAtId, sql: expiresAtSql },
    { id: intensityId, sql: intensitySql },
    { id: globalStreakId, sql: globalStreakSql },
  ], expoDb);
}
