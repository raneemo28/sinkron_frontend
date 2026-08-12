import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

const expoDb = openDatabaseSync('sinkron.db');

export const db = drizzle(expoDb, { schema });

export async function initializeDatabase() {
  try {
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_session (id TEXT PRIMARY KEY, user_id TEXT, access_token TEXT, refresh_token TEXT, expires_at INTEGER)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_user (id TEXT PRIMARY KEY, name TEXT, email TEXT NOT NULL UNIQUE, settings TEXT, created_at INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_category (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, has_habits INTEGER NOT NULL DEFAULT 0, is_synced INTEGER NOT NULL DEFAULT 0, server_id TEXT, created_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_habit (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT REFERENCES local_category(id), frequency TEXT NOT NULL, plan_type TEXT NOT NULL, core_value TEXT, scheduled_time TEXT, duration TEXT, is_archived INTEGER NOT NULL DEFAULT 0, is_deleted INTEGER NOT NULL DEFAULT 0, is_synced INTEGER NOT NULL DEFAULT 0, server_id TEXT, created_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_commitment (id TEXT PRIMARY KEY, habit_id TEXT REFERENCES local_habit(id), title TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, days_of_week TEXT NOT NULL, intensity INTEGER NOT NULL DEFAULT 1, is_synced INTEGER NOT NULL DEFAULT 0, server_id TEXT, created_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_completion_log (id TEXT PRIMARY KEY, habit_id TEXT REFERENCES local_habit(id), date TEXT NOT NULL, completed_at INTEGER NOT NULL DEFAULT 0, is_synced INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_streak (id TEXT PRIMARY KEY, habit_id TEXT REFERENCES local_habit(id), current_streak INTEGER NOT NULL DEFAULT 0, best_streak INTEGER NOT NULL DEFAULT 0, last_completed_date TEXT)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_badge (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, icon TEXT, criteria TEXT)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_user_badge (id TEXT PRIMARY KEY, user_id TEXT REFERENCES local_user(id), badge_id TEXT REFERENCES local_badge(id), unlocked_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_conversation (id TEXT PRIMARY KEY, user_id TEXT REFERENCES local_user(id), type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', trigger_reason TEXT, is_synced INTEGER NOT NULL DEFAULT 0, server_id TEXT, created_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_message (id TEXT PRIMARY KEY, conversation_id TEXT REFERENCES local_conversation(id), role TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS local_entry_analysis (id TEXT PRIMARY KEY, conversation_id TEXT REFERENCES local_conversation(id), mood_rating INTEGER, emotion_detected TEXT, cbt_technique_suggested TEXT, is_synced INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL DEFAULT 0)`);
    await expoDb.execSync(`CREATE TABLE IF NOT EXISTS sync_queue (id TEXT PRIMARY KEY, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, action TEXT NOT NULL, payload TEXT, retry_count INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)`);
    try {
      await expoDb.execSync(`ALTER TABLE local_session ADD COLUMN expires_at INTEGER`);
    } catch {
      // column may already exist
    }
    try {
      await expoDb.execSync(`ALTER TABLE local_commitment ADD COLUMN intensity INTEGER DEFAULT 1`);
    } catch {
      // column may already exist
    }
  } catch (e) {
    console.error('Failed to initialize database:', e);
  }
}
