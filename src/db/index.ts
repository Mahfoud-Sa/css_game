import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;
let dbInstance: NodePgDatabase<typeof schema> | null = null;

const PLACEHOLDER_HOSTS = new Set(['base', 'host', 'hostname', 'your-host', 'your_host', 'example.com']);

function normalizeDatabaseUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Handle accidentally pasted env assignment or psql CLI command
  cleaned = cleaned.replace(/^DATABASE_URL\s*=\s*/i, '').trim();
  cleaned = cleaned.replace(/^psql\s+/i, '').trim();

  // Strip matching surrounding quotes
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || PLACEHOLDER_HOSTS.has(hostname)) {
      return null;
    }
    return cleaned;
  } catch {
    return null;
  }
}

function shouldUseSsl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
    if (sslMode === 'disable') return false;
    if (
      sslMode === 'require' ||
      sslMode === 'verify-ca' ||
      sslMode === 'verify-full'
    ) {
      return true;
    }
    const host = parsed.hostname.toLowerCase();
    return (
      host.includes('.neon.tech') ||
      host.includes('.supabase.') ||
      host.includes('.render.com') ||
      host.includes('.railway.app')
    );
  } catch {
    return false;
  }
}

export function isDatabaseConfigured(): boolean {
  return normalizeDatabaseUrl(process.env.DATABASE_URL) !== null;
}

/**
 * Lazily creates the PostgreSQL connection pool on first request.
 * Never opens a connection eagerly on server startup.
 */
export function getDb(): NodePgDatabase<typeof schema> {
  const connectionString = normalizeDatabaseUrl(process.env.DATABASE_URL);
  if (!connectionString) {
    throw new Error('Database URL is not configured or invalid');
  }
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: true } : false,
    });

    poolInstance.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err.message);
    });
  }
  if (!dbInstance) {
    dbInstance = drizzle(poolInstance, { schema });
  }
  return dbInstance;
}
