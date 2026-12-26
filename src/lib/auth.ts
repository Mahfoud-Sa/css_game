import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Request } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { App as AdminApp, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { fileURLToPath } from 'url';
import { getDb, isDatabaseConfigured } from '../db/index.ts';
import { sessions, users } from '../db/schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let firebaseAdminApp: AdminApp | null = null;

function getFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: unknown };
    if (
      typeof raw.projectId === 'string' &&
      raw.projectId.trim().length > 0 &&
      raw.projectId !== 'remixed-project-id'
    ) {
      return raw.projectId.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export interface VerifiedGoogleIdentity {
  uid: string;
  email: string;
  displayName: string;
}

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleIdentity | null> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error('Firebase project is not configured');
  }
  if (!firebaseAdminApp) {
    firebaseAdminApp = getApps().length ? getApp() : initializeApp({ projectId });
  }
  try {
    // Verifying ID tokens with projectId only needs no IAM permissions
    const decoded = await getAdminAuth(firebaseAdminApp).verifyIdToken(idToken);
    const email = normalizeEmail(decoded.email);
    if (!email || decoded.email_verified !== true || !decoded.uid) {
      return null;
    }
    const displayName = normalizeDisplayName(decoded.name, email);
    return {
      uid: decoded.uid,
      email,
      displayName,
    };
  } catch {
    return null;
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SCRYPT_KEYLEN = 64;

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 25;
const authAttempts = new Map<string, { count: number; resetAt: number }>();

export interface PublicUser {
  id: number;
  email: string;
  displayName: string;
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 254 || !EMAIL_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function normalizeDisplayName(raw: unknown, fallbackEmail: string): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/\s+/g, ' ');
    if (cleaned.length >= 1 && cleaned.length <= 40) {
      return cleaned;
    }
    if (cleaned.length > 40) {
      return cleaned.slice(0, 40);
    }
  }
  const localPart = fallbackEmail.split('@')[0] ?? 'Player';
  return localPart.slice(0, 40);
}

export function isValidPassword(raw: unknown): raw is string {
  return typeof raw === 'string' && raw.length >= 8 && raw.length <= 128;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const expected = Buffer.from(keyHex, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = /^Bearer\s+([0-9a-f]{64})$/i.exec(header.trim());
  return match ? match[1] : null;
}

export async function createSession(userId: number): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const db = getDb();
  await db.insert(sessions).values({
    tokenHash,
    userId,
    expiresAt,
  });

  return token;
}

export async function getAuthenticatedUser(req: Request): Promise<PublicUser | null> {
  if (!isDatabaseConfigured()) return null;
  const token = extractBearerToken(req);
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const db = getDb();

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  return rows[0] ?? null;
}

export async function deleteSessionByToken(token: string): Promise<void> {
  const db = getDb();
  await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
}

export function isAuthRateLimited(req: Request): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : '') ||
    req.ip ||
    req.socket.remoteAddress ||
    'unknown';

  const now = Date.now();
  const entry = authAttempts.get(clientIp);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(clientIp, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (authAttempts.size > 5000) {
      for (const [key, val] of authAttempts) {
        if (now > val.resetAt) authAttempts.delete(key);
      }
    }
    return false;
  }

  entry.count += 1;
  return entry.count > RATE_MAX_ATTEMPTS;
}
