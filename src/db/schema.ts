import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { createId } from './utils/id';

export const localUser = sqliteTable('local_user', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name'),
  email: text('email').notNull().unique(),
  settings: text('settings'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localCategory = sqliteTable('local_category', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  description: text('description'),
  isSynced: integer('is_synced', { mode: 'boolean' }).notNull().default(false),
  serverId: text('server_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localHabit = sqliteTable('local_habit', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  title: text('title').notNull(),
  categoryId: text('category_id').references(() => localCategory.id, { onDelete: 'restrict' }),
  frequency: text('frequency').notNull(),
  planType: text('plan_type').notNull(),
  coreValue: text('core_value'),
  scheduledTime: text('scheduled_time'),
  duration: text('duration'),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  isDeleted: integer('is_deleted', { mode: 'boolean' }).notNull().default(false),
  isSynced: integer('is_synced', { mode: 'boolean' }).notNull().default(false),
  serverId: text('server_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localCommitment = sqliteTable('local_commitment', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  habitId: text('habit_id').references(() => localHabit.id),
  title: text('title').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  daysOfWeek: text('days_of_week').notNull(),
  intensity: integer('intensity').notNull().default(1),
  isSynced: integer('is_synced', { mode: 'boolean' }).notNull().default(false),
  serverId: text('server_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localCompletionLog = sqliteTable('local_completion_log', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  habitId: text('habit_id').references(() => localHabit.id),
  date: text('date').notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  isSynced: integer('is_synced', { mode: 'boolean' }).notNull().default(false),
});

export const localStreak = sqliteTable('local_streak', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  habitId: text('habit_id').references(() => localHabit.id),
  currentStreak: integer('current_streak').notNull().default(0),
  bestStreak: integer('best_streak').notNull().default(0),
  lastCompletedDate: text('last_completed_date'),
});

export const localBadge = sqliteTable('local_badge', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  description: text('description'),
  icon: text('icon'),
  criteria: text('criteria'),
});

export const localUserBadge = sqliteTable('local_user_badge', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  userId: text('user_id').references(() => localUser.id),
  badgeId: text('badge_id').references(() => localBadge.id),
  unlockedAt: integer('unlocked_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localConversation = sqliteTable('local_conversation', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  userId: text('user_id').references(() => localUser.id),
  type: text('type').notNull(),
  status: text('status').notNull().default('active'),
  triggerReason: text('trigger_reason'),
  isSynced: integer('is_synced', { mode: 'boolean' }).notNull().default(false),
  serverId: text('server_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localMessage = sqliteTable('local_message', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  conversationId: text('conversation_id').references(() => localConversation.id),
  role: text('role').notNull(),
  content: text('content').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localEntryAnalysis = sqliteTable('local_entry_analysis', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  messageId: text('message_id').references(() => localMessage.id),
  moodRating: integer('mood_rating'),
  emotionDetected: text('emotion_detected'),
  cbtTechniqueSuggested: text('cbt_technique_suggested'),
  isSynced: integer('is_synced', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const syncQueue = sqliteTable('sync_queue', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  action: text('action').notNull(),
  payload: text('payload'),
  retryCount: integer('retry_count').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const localSession = sqliteTable('local_session', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  userId: text('user_id').references(() => localUser.id).notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  expiresAt: integer('expires_at', { mode: 'timestamp' }),
});

export const localMigration = sqliteTable('_migrations', {
  id: text('id').primaryKey(),
  appliedAt: integer('applied_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});
export const globalStreak = sqliteTable('global_streak', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  userId: text('user_id').references(() => localUser.id).notNull(),
  currentStreak: integer('current_streak').notNull().default(0),
  bestStreak: integer('best_streak').notNull().default(0),
  lastCompletedDate: text('last_completed_date'),
});
