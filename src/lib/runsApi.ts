import type { RecentRun, RunSummary, SavedProgress } from './runnerTypes';

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface RemoteStatsPayload {
  bestScore: number;
  bestStreak: number;
  totalRuns: number;
  recentRuns: RecentRun[];
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function authHeaders(token: string, hasJsonBody = false): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: unknown };
    if (typeof data?.error === 'string' && data.error.trim().length > 0) {
      return data.error;
    }
  } catch {
    // Ignore non-JSON error responses
  }
  return fallback;
}

export async function registerUser(
  email: string,
  password: string,
  displayName: string
): Promise<AuthResult> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName }),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res, 'Unable to create account.'));
  }
  return (await res.json()) as AuthResult;
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res, 'Unable to sign in.'));
  }
  return (await res.json()) as AuthResult;
}

export async function exchangeGoogleIdToken(idToken: string): Promise<AuthResult> {
  const res = await fetch('/api/auth/google', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res, 'Unable to sign in with Google.'));
  }
  return (await res.json()) as AuthResult;
}

export async function logoutUser(token: string): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: authHeaders(token),
    });
  } catch {
    // Ignore network errors during logout
  }
}

export async function fetchRemoteStats(token: string): Promise<RemoteStatsPayload | null> {
  try {
    const res = await fetch('/api/runs', { headers: authHeaders(token) });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<RemoteStatsPayload>;
    if (
      typeof data.bestScore !== 'number' ||
      typeof data.bestStreak !== 'number' ||
      typeof data.totalRuns !== 'number' ||
      !Array.isArray(data.recentRuns)
    ) {
      return null;
    }
    return {
      bestScore: data.bestScore,
      bestStreak: data.bestStreak,
      totalRuns: data.totalRuns,
      recentRuns: data.recentRuns,
    };
  } catch {
    return null;
  }
}

export async function saveRemoteRun(token: string, summary: RunSummary): Promise<RecentRun | null> {
  try {
    const res = await fetch('/api/runs', {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({
        score: summary.score,
        fixedCount: summary.fixedCount,
        totalBugs: summary.totalBugs,
        hintsUsed: summary.hintsUsed,
        maxStreak: summary.maxStreak,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as RecentRun;
  } catch {
    return null;
  }
}

export async function clearRemoteRuns(token: string): Promise<boolean> {
  try {
    const res = await fetch('/api/runs', {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchRemoteProgress(token: string): Promise<SavedProgress | null> {
  try {
    const res = await fetch('/api/progress', { headers: authHeaders(token) });
    if (!res.ok) return null;
    const data = (await res.json()) as { progress?: SavedProgress | null };
    return data.progress ?? null;
  } catch {
    return null;
  }
}

export async function saveRemoteProgress(token: string, progress: SavedProgress): Promise<boolean> {
  try {
    const res = await fetch('/api/progress', {
      method: 'PUT',
      headers: authHeaders(token, true),
      body: JSON.stringify(progress),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearRemoteProgress(token: string): Promise<boolean> {
  try {
    const res = await fetch('/api/progress', {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    return res.ok;
  } catch {
    return false;
  }
}
