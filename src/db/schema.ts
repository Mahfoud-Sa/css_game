import { index, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash'),
  googleUid: text('google_uid').unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('sessions_user_idx').on(table.userId)]
);

export const userProgress = pgTable('user_progress', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  levelIndex: integer('level_index').notNull().default(0),
  score: integer('score').notNull().default(0),
  streak: integer('streak').notNull().default(0),
  maxStreak: integer('max_streak').notNull().default(0),
  fixedCount: integer('fixed_count').notNull().default(0),
  hintsUsed: integer('hints_used').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const gameRuns = pgTable(
  'game_runs',
  {
    id: serial('id').primaryKey(),
    playerId: text('player_id').notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    score: integer('score').notNull(),
    fixedCount: integer('fixed_count').notNull(),
    totalBugs: integer('total_bugs').notNull(),
    hintsUsed: integer('hints_used').notNull().default(0),
    maxStreak: integer('max_streak').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('game_runs_player_created_idx').on(table.playerId, table.createdAt),
    index('game_runs_user_created_idx').on(table.userId, table.createdAt),
  ]
);

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type UserProgressRow = typeof userProgress.$inferSelect;
export type GameRunRow = typeof gameRuns.$inferSelect;
export type NewGameRunRow = typeof gameRuns.$inferInsert;
