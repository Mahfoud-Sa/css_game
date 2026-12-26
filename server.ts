import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { desc, eq, sql } from 'drizzle-orm';
import { fileURLToPath } from 'url';
import { getDb, isDatabaseConfigured } from './src/db/index.ts';
import { gameRuns, userProgress, users } from './src/db/schema.ts';
import {
  PublicUser,
  createSession,
  deleteSessionByToken,
  extractBearerToken,
  getAuthenticatedUser,
  hashPassword,
  isAuthRateLimited,
  isValidPassword,
  normalizeDisplayName,
  normalizeEmail,
  verifyGoogleIdToken,
  verifyPassword,
} from './src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function formatRunDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === '23505' || err.cause?.code === '23505';
}

async function requireAuth(req: Request, res: Response): Promise<PublicUser | null> {
  if (!isDatabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured' });
    return null;
  }
  const user = await getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return user;
}

async function createServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Lightweight health check (does not query the database eagerly)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      databaseConfigured: isDatabaseConfigured(),
    });
  });

  // Register a new account and return a Bearer session token
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }
    if (isAuthRateLimited(req)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const email = normalizeEmail(body?.email);
    const password = body?.password;

    if (!email) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidPassword(password)) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const displayName = normalizeDisplayName(body?.displayName, email);

    try {
      const db = getDb();
      const [created] = await db
        .insert(users)
        .values({
          email,
          displayName,
          passwordHash: hashPassword(password),
        })
        .returning({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
        });

      const token = await createSession(created.id);
      res.status(201).json({ token, user: created });
    } catch (error) {
      if (isUniqueViolation(error)) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      console.error('Failed to register user:', error);
      res.status(500).json({ error: 'Unable to create account right now.' });
    }
  });

  // Sign in with email and password
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }
    if (isAuthRateLimited(req)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const email = normalizeEmail(body?.email);
    const password = body?.password;

    if (!email || typeof password !== 'string' || password.length === 0 || password.length > 128) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    try {
      const db = getDb();
      const rows = await db
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          passwordHash: users.passwordHash,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      const found = rows[0];
      if (!found || !verifyPassword(password, found.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = await createSession(found.id);
      res.json({
        token,
        user: {
          id: found.id,
          email: found.email,
          displayName: found.displayName,
        },
      });
    } catch (error) {
      console.error('Failed to log in user:', error);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  // Sign in or register via verified Google (Firebase) ID token
  app.post('/api/auth/google', async (req: Request, res: Response) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }
    if (isAuthRateLimited(req)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    const authHeader = req.headers.authorization;
    const headerToken =
      typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader.trim())
        ? authHeader.trim().replace(/^Bearer\s+/i, '').trim()
        : null;
    const body = req.body as Record<string, unknown> | undefined;
    const rawToken =
      headerToken || (typeof body?.idToken === 'string' ? body.idToken.trim() : null);

    if (!rawToken || rawToken.length < 20 || rawToken.length > 4096) {
      res.status(400).json({ error: 'Valid Google sign-in token is required.' });
      return;
    }

    try {
      const identity = await verifyGoogleIdToken(rawToken);
      if (!identity) {
        res.status(401).json({ error: 'Google sign-in could not be verified.' });
        return;
      }

      const db = getDb();
      let userRow: PublicUser | undefined;

      const byUid = await db
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
        })
        .from(users)
        .where(eq(users.googleUid, identity.uid))
        .limit(1);

      if (byUid[0]) {
        userRow = byUid[0];
      } else {
        const byEmail = await db
          .select({
            id: users.id,
            email: users.email,
            displayName: users.displayName,
            googleUid: users.googleUid,
          })
          .from(users)
          .where(eq(users.email, identity.email))
          .limit(1);

        if (byEmail[0]) {
          if (!byEmail[0].googleUid) {
            await db
              .update(users)
              .set({ googleUid: identity.uid })
              .where(eq(users.id, byEmail[0].id));
          }
          userRow = {
            id: byEmail[0].id,
            email: byEmail[0].email,
            displayName: byEmail[0].displayName,
          };
        } else {
          const [created] = await db
            .insert(users)
            .values({
              email: identity.email,
              displayName: identity.displayName,
              passwordHash: null,
              googleUid: identity.uid,
            })
            .returning({
              id: users.id,
              email: users.email,
              displayName: users.displayName,
            });
          userRow = created;
        }
      }

      const token = await createSession(userRow.id);
      res.json({ token, user: userRow });
    } catch (error) {
      console.error('Failed to complete Google sign-in:', error);
      res.status(500).json({ error: 'Unable to sign in with Google right now.' });
    }
  });

  // Invalidate current session token
  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token && isDatabaseConfigured()) {
      try {
        await deleteSessionByToken(token);
      } catch (error) {
        console.error('Failed to delete session:', error);
      }
    }
    res.json({ ok: true });
  });

  // Verify current session
  app.get('/api/auth/me', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;
      res.json({ user });
    } catch (error) {
      console.error('Failed to verify session:', error);
      res.status(500).json({ error: 'Unable to verify session right now.' });
    }
  });

  // Load saved level progress for the authenticated user
  app.get('/api/progress', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;

      const db = getDb();
      const rows = await db
        .select({
          levelIndex: userProgress.levelIndex,
          score: userProgress.score,
          streak: userProgress.streak,
          maxStreak: userProgress.maxStreak,
          fixedCount: userProgress.fixedCount,
          hintsUsed: userProgress.hintsUsed,
        })
        .from(userProgress)
        .where(eq(userProgress.userId, user.id))
        .limit(1);

      res.json({ progress: rows[0] ?? null });
    } catch (error) {
      console.error('Failed to load progress:', error);
      res.status(500).json({ error: 'Unable to load progress right now.' });
    }
  });

  // Save in-progress run state for the authenticated user
  app.put('/api/progress', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;

      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request body' });
        return;
      }

      const { levelIndex, score, streak, maxStreak, fixedCount, hintsUsed } = body;
      if (
        !isIntInRange(levelIndex, 0, 99) ||
        !isIntInRange(score, 0, 100000) ||
        !isIntInRange(streak, 0, 100) ||
        !isIntInRange(maxStreak, 0, 100) ||
        !isIntInRange(fixedCount, 0, 100) ||
        !isIntInRange(hintsUsed, 0, 1000)
      ) {
        res.status(400).json({ error: 'Invalid progress values' });
        return;
      }

      const db = getDb();
      const now = new Date();
      await db
        .insert(userProgress)
        .values({
          userId: user.id,
          levelIndex,
          score,
          streak,
          maxStreak,
          fixedCount,
          hintsUsed,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: userProgress.userId,
          set: {
            levelIndex,
            score,
            streak,
            maxStreak,
            fixedCount,
            hintsUsed,
            updatedAt: now,
          },
        });

      res.json({ ok: true });
    } catch (error) {
      console.error('Failed to save progress:', error);
      res.status(500).json({ error: 'Unable to save progress right now.' });
    }
  });

  // Clear saved in-progress state for the authenticated user
  app.delete('/api/progress', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;

      const db = getDb();
      await db.delete(userProgress).where(eq(userProgress.userId, user.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Failed to clear progress:', error);
      res.status(500).json({ error: 'Unable to clear progress right now.' });
    }
  });

  // Fetch authenticated user's summary stats and recent runs
  app.get('/api/runs', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;

      const db = getDb();
      const [recentRows, aggRows] = await Promise.all([
        db
          .select({
            id: gameRuns.id,
            score: gameRuns.score,
            fixedCount: gameRuns.fixedCount,
            totalBugs: gameRuns.totalBugs,
            hintsUsed: gameRuns.hintsUsed,
            maxStreak: gameRuns.maxStreak,
            createdAt: gameRuns.createdAt,
          })
          .from(gameRuns)
          .where(eq(gameRuns.userId, user.id))
          .orderBy(desc(gameRuns.createdAt))
          .limit(8),
        db
          .select({
            bestScore: sql<number>`coalesce(max(${gameRuns.score}), 0)::int`,
            bestStreak: sql<number>`coalesce(max(${gameRuns.maxStreak}), 0)::int`,
            totalRuns: sql<number>`count(*)::int`,
          })
          .from(gameRuns)
          .where(eq(gameRuns.userId, user.id)),
      ]);

      const totals = aggRows[0] ?? { bestScore: 0, bestStreak: 0, totalRuns: 0 };

      res.json({
        bestScore: totals.bestScore,
        bestStreak: totals.bestStreak,
        totalRuns: totals.totalRuns,
        recentRuns: recentRows.map((row) => ({
          id: String(row.id),
          score: row.score,
          fixedCount: row.fixedCount,
          totalBugs: row.totalBugs,
          hintsUsed: row.hintsUsed,
          playedAt: formatRunDate(row.createdAt),
        })),
      });
    } catch (error) {
      console.error('Failed to load game runs:', error);
      res.status(500).json({ error: 'Unable to load scores right now' });
    }
  });

  // Save a completed run for the authenticated user
  app.post('/api/runs', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;

      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request body' });
        return;
      }

      const { score, fixedCount, totalBugs, hintsUsed, maxStreak } = body;

      if (!isIntInRange(totalBugs, 1, 100)) {
        res.status(400).json({ error: 'Invalid totalBugs value' });
        return;
      }
      if (!isIntInRange(score, 0, 100000)) {
        res.status(400).json({ error: 'Invalid score value' });
        return;
      }
      if (!isIntInRange(fixedCount, 0, totalBugs)) {
        res.status(400).json({ error: 'Invalid fixedCount value' });
        return;
      }
      if (!isIntInRange(hintsUsed, 0, 1000)) {
        res.status(400).json({ error: 'Invalid hintsUsed value' });
        return;
      }
      if (!isIntInRange(maxStreak, 0, totalBugs)) {
        res.status(400).json({ error: 'Invalid maxStreak value' });
        return;
      }

      const db = getDb();
      const [inserted] = await db
        .insert(gameRuns)
        .values({
          playerId: `user-${user.id}`,
          userId: user.id,
          score,
          fixedCount,
          totalBugs,
          hintsUsed,
          maxStreak,
        })
        .returning({
          id: gameRuns.id,
          score: gameRuns.score,
          fixedCount: gameRuns.fixedCount,
          totalBugs: gameRuns.totalBugs,
          hintsUsed: gameRuns.hintsUsed,
          createdAt: gameRuns.createdAt,
        });

      res.status(201).json({
        id: String(inserted.id),
        score: inserted.score,
        fixedCount: inserted.fixedCount,
        totalBugs: inserted.totalBugs,
        hintsUsed: inserted.hintsUsed,
        playedAt: formatRunDate(inserted.createdAt),
      });
    } catch (error) {
      console.error('Failed to save game run:', error);
      res.status(500).json({ error: 'Unable to save run right now' });
    }
  });

  // Delete only the authenticated user's runs
  app.delete('/api/runs', async (req: Request, res: Response) => {
    try {
      const user = await requireAuth(req, res);
      if (!user) return;

      const db = getDb();
      await db.delete(gameRuns).where(eq(gameRuns.userId, user.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Failed to clear game runs:', error);
      res.status(500).json({ error: 'Unable to clear scores right now' });
    }
  });

  // Mount Vite middleware in development, static dist in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
