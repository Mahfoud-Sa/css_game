import type { Language } from './i18n';

export interface RecentRun {
  id: string;
  score: number;
  fixedCount: number;
  totalBugs: number;
  hintsUsed: number;
  playedAt: string;
}

export interface GameStats {
  bestScore: number;
  bestStreak: number;
  totalRuns: number;
  soundEnabled: boolean;
  language: Language;
  recentRuns: RecentRun[];
}

export interface RunSummary {
  score: number;
  fixedCount: number;
  totalBugs: number;
  hintsUsed: number;
  maxStreak: number;
  isNewBest: boolean;
}

export const STATS_STORAGE_KEY = 'launchpad_css_bugfix_stats_v1';

export const DEFAULT_STATS: GameStats = {
  bestScore: 0,
  bestStreak: 0,
  totalRuns: 0,
  soundEnabled: true,
  language: 'en',
  recentRuns: [],
};

export function loadGameStats(): GameStats {
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      language: parsed.language === 'ar' ? 'ar' : 'en',
      recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns.slice(0, 8) : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveGameStats(stats: GameStats) {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota issues
  }
}

export interface SavedProgress {
  levelIndex: number;
  score: number;
  streak: number;
  maxStreak: number;
  fixedCount: number;
  hintsUsed: number;
}

export const PROGRESS_STORAGE_KEY = 'launchpad_css_bugfix_progress_v1';

export function loadSavedProgress(): SavedProgress | null {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    if (typeof parsed.levelIndex !== 'number' || parsed.levelIndex < 0) {
      return null;
    }
    return {
      levelIndex: Math.floor(parsed.levelIndex),
      score: typeof parsed.score === 'number' && parsed.score >= 0 ? Math.floor(parsed.score) : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? Math.floor(parsed.streak) : 0,
      maxStreak: typeof parsed.maxStreak === 'number' && parsed.maxStreak >= 0 ? Math.floor(parsed.maxStreak) : 0,
      fixedCount: typeof parsed.fixedCount === 'number' && parsed.fixedCount >= 0 ? Math.floor(parsed.fixedCount) : 0,
      hintsUsed: typeof parsed.hintsUsed === 'number' && parsed.hintsUsed >= 0 ? Math.floor(parsed.hintsUsed) : 0,
    };
  } catch {
    return null;
  }
}

export function saveSavedProgress(progress: SavedProgress | null) {
  try {
    if (!progress) {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues
  }
}

