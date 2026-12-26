/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Award, Languages, LogOut, Play, RotateCcw, Trophy, User } from 'lucide-react';
import { AuthModal, AuthSuccessPayload } from './components/AuthModal';
import { BugGame } from './components/BugGame';
import { playButtonClick } from './lib/audio';
import { BUG_LEVELS } from './lib/bugLevels';
import { signOutGoogle } from './lib/firebaseAuth';
import { TRANSLATIONS } from './lib/i18n';
import {
  DEFAULT_STATS,
  GameStats,
  RunSummary,
  SavedProgress,
  loadGameStats,
  loadSavedProgress,
  saveGameStats,
  saveSavedProgress,
} from './lib/runnerTypes';
import {
  AuthUser,
  clearRemoteProgress,
  clearRemoteRuns,
  fetchRemoteProgress,
  fetchRemoteStats,
  logoutUser,
  saveRemoteProgress,
  saveRemoteRun,
} from './lib/runsApi';

type Screen = 'TITLE_MENU' | 'PLAYING' | 'SCORES' | 'GAME_OVER' | 'EXITED';

export default function App() {
  const [screen, setScreen] = useState<Screen>('TITLE_MENU');
  const [isPaused, setIsPaused] = useState(false);
  const [runKey, setRunKey] = useState(1);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [stats, setStats] = useState<GameStats>(loadGameStats);
  const [savedProgress, setSavedProgress] = useState<SavedProgress | null>(loadSavedProgress);
  const [confirmClear, setConfirmClear] = useState(false);

  // Auth token stays strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    saveGameStats(stats);
  }, [stats]);

  useEffect(() => {
    saveSavedProgress(savedProgress);
  }, [savedProgress]);

  useEffect(() => {
    document.documentElement.lang = stats.language;
    document.documentElement.dir = stats.language === 'ar' ? 'rtl' : 'ltr';
  }, [stats.language]);

  const t = TRANSLATIONS[stats.language];
  const totalBugs = BUG_LEVELS.length;
  const hasResumeProgress =
    savedProgress !== null && savedProgress.levelIndex > 0 && savedProgress.levelIndex < totalBugs;

  const hydrateFromCloud = useCallback(async (token: string) => {
    const [remoteStats, remoteProgress] = await Promise.all([
      fetchRemoteStats(token),
      fetchRemoteProgress(token),
    ]);
    if (remoteStats) {
      setStats((prev) => ({
        ...prev,
        bestScore: remoteStats.bestScore,
        bestStreak: remoteStats.bestStreak,
        totalRuns: remoteStats.totalRuns,
        recentRuns: remoteStats.recentRuns,
      }));
    }
    if (remoteProgress) {
      setSavedProgress(remoteProgress);
    }
  }, []);

  const handleAuthSuccess = useCallback(
    (result: AuthSuccessPayload) => {
      setAuthToken(result.token);
      setAuthUser(result.user);
      setShowAuthModal(false);
      if (result.token) {
        void hydrateFromCloud(result.token);
      }
    },
    [hydrateFromCloud]
  );

  const handleSignOut = useCallback(() => {
    const token = authToken;
    setAuthToken(null);
    setAuthUser(null);
    void signOutGoogle();
    if (token) {
      void logoutUser(token);
    }
  }, [authToken]);

  const handleProgressChange = useCallback(
    (progress: SavedProgress) => {
      setSavedProgress(progress);
      if (authToken) {
        void saveRemoteProgress(authToken, progress);
      }
    },
    [authToken]
  );

  const startRun = () => {
    playButtonClick(stats.soundEnabled);
    setIsPaused(false);
    setConfirmClear(false);
    setRunKey((k) => k + 1);
    setScreen('PLAYING');
  };

  const restartRun = () => {
    playButtonClick(stats.soundEnabled);
    setSavedProgress(null);
    if (authToken) {
      void clearRemoteProgress(authToken);
    }
    setIsPaused(false);
    setConfirmClear(false);
    setRunKey((k) => k + 1);
    setScreen('PLAYING');
  };

  const openScores = () => {
    playButtonClick(stats.soundEnabled);
    setConfirmClear(false);
    setScreen('SCORES');
  };

  const handleExit = () => {
    playButtonClick(stats.soundEnabled);
    setIsPaused(false);
    setConfirmClear(false);
    setScreen('EXITED');
  };

  const goHome = useCallback(() => {
    setIsPaused(false);
    setConfirmClear(false);
    setScreen('TITLE_MENU');
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const handleToggleSound = useCallback(() => {
    setStats((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleToggleLanguage = useCallback(() => {
    playButtonClick(stats.soundEnabled);
    setStats((prev) => ({ ...prev, language: prev.language === 'en' ? 'ar' : 'en' }));
  }, [stats.soundEnabled]);

  const handleGameOver = useCallback(
    (summary: RunSummary) => {
      setLastSummary(summary);
      setIsPaused(false);
      setSavedProgress(null);
      if (authToken) {
        void clearRemoteProgress(authToken);
      }
      const entry = {
        id: `${Date.now()}`,
        score: summary.score,
        fixedCount: summary.fixedCount,
        totalBugs: summary.totalBugs,
        hintsUsed: summary.hintsUsed,
        playedAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      };
      setStats((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, summary.score),
        bestStreak: Math.max(prev.bestStreak, summary.maxStreak),
        totalRuns: prev.totalRuns + 1,
        recentRuns: [entry, ...prev.recentRuns].slice(0, 8),
      }));
      if (authToken) {
        void saveRemoteRun(authToken, summary).then((saved) => {
          if (!saved) return;
          setStats((prev) => ({
            ...prev,
            recentRuns: [
              saved,
              ...prev.recentRuns.filter((r) => r.id !== entry.id && r.id !== saved.id),
            ].slice(0, 8),
          }));
        });
      }
      setScreen('GAME_OVER');
    },
    [authToken]
  );

  const handleResetScores = () => {
    setStats({
      ...DEFAULT_STATS,
      soundEnabled: stats.soundEnabled,
      language: stats.language,
    });
    if (authToken) {
      void clearRemoteRuns(authToken);
    }
    setConfirmClear(false);
  };

  if (screen === 'PLAYING') {
    return (
      <>
        <BugGame
          key={runKey}
          bestScore={stats.bestScore}
          soundEnabled={stats.soundEnabled}
          language={stats.language}
          isPaused={isPaused}
          initialProgress={savedProgress}
          userDisplayName={authUser?.displayName ?? null}
          onOpenAuth={() => setShowAuthModal(true)}
          onSignOut={handleSignOut}
          onProgressChange={handleProgressChange}
          onTogglePause={handleTogglePause}
          onToggleSound={handleToggleSound}
          onToggleLanguage={handleToggleLanguage}
          onRestart={restartRun}
          onGoHome={goHome}
          onGameOver={handleGameOver}
        />
        {showAuthModal && (
          <AuthModal
            language={stats.language}
            onClose={() => setShowAuthModal(false)}
            onSuccess={handleAuthSuccess}
          />
        )}
      </>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-canvas text-ink select-none">
      {/* Subtle animated backdrop — expands horizontally on 16:10 and 21:9 without stretching */}
      <div
        dir="ltr"
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none"
      >
        <div
          className="animate-grid-drift absolute inset-y-0 left-0 right-[-40px]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(0, 98, 207, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 98, 207, 0.035) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-line" />
        <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-line" />
        {/* 16:9 reference playfield stage — keeps player (22% from left) and obstacle spawn distance fixed on ultrawide displays */}
        <div className="@container absolute inset-y-0 left-1/2 -translate-x-1/2 w-[min(100vw,177.78dvh)] h-full">
          <div className="animate-wall-1 absolute inset-y-0 left-0 w-12 flex flex-col justify-between py-8 opacity-45">
            <div className="h-[28%] rounded-lg bg-surface-hover border border-line" />
            <div className="h-[28%] rounded-lg bg-surface-hover border border-line" />
          </div>
          <div className="animate-wall-2 absolute inset-y-0 left-0 w-14 flex flex-col justify-start pt-8 opacity-45">
            <div className="h-[18%] rounded-b-lg bg-surface-hover border-b-2 border-orange" />
            <div className="mt-auto mb-8 h-[28%] rounded-lg bg-surface-hover border border-line" />
          </div>
          <div className="animate-runner-bob absolute left-[22%] top-1/2 -mt-7 w-14 h-14 rounded-xl bg-accent/90 border border-accent-soft/60 flex items-center justify-center font-mono text-xs font-semibold text-white opacity-80">
            CSS
          </div>
        </div>
        <div className="absolute inset-0 bg-white/55" />
      </div>

      {/* Top Controls: Account + Language Toggle */}
      <div className="absolute top-5 end-5 z-20 flex items-center gap-2">
        {authUser ? (
          <div className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-lg bg-surface/90 border border-line text-xs font-medium text-ink">
            <User className="w-3.5 h-3.5 text-accent-soft shrink-0" aria-hidden="true" />
            <span className="max-w-[120px] truncate">{authUser.displayName}</span>
            <span className="text-line">|</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-ink-muted hover:text-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.signOut}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              playButtonClick(stats.soundEnabled);
              setShowAuthModal(true);
            }}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-surface/90 hover:bg-surface-hover border border-line text-xs font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            <User className="w-4 h-4 text-accent-soft" aria-hidden="true" />
            <span>{t.signIn}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleLanguage}
          aria-label={t.switchLanguageAria}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-surface/90 hover:bg-surface-hover border border-line text-xs font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
        >
          <Languages className="w-4 h-4 text-accent-soft" aria-hidden="true" />
          <span dir="ltr">{stats.language === 'en' ? 'EN · العربية' : 'العربية · EN'}</span>
        </button>
      </div>

      {/* Home Menu */}
      {screen === 'TITLE_MENU' && (
        <main className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6">
          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-ink mb-12 text-center">
            Launchpad
          </h1>

          <div className="flex flex-col gap-3.5 w-full max-w-[260px]">
            <button
              type="button"
              onClick={startRun}
              className="inline-flex items-center justify-center gap-3 w-full h-14 rounded-xl bg-accent hover:bg-accent-hover text-white text-lg font-semibold tracking-tight transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current rtl:rotate-180" />
              {hasResumeProgress
                ? t.continueRun(savedProgress.levelIndex + 1, totalBugs)
                : t.play}
            </button>

            <button
              type="button"
              onClick={openScores}
              className="inline-flex items-center justify-center gap-3 w-full h-14 rounded-xl bg-surface hover:bg-surface-hover border border-line text-ink text-lg font-semibold tracking-tight transition-colors cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-ochre-soft" />
              {t.score}
            </button>

            <button
              type="button"
              onClick={handleExit}
              className="inline-flex items-center justify-center gap-3 w-full h-14 rounded-xl bg-transparent hover:bg-surface border border-line text-ink-muted hover:text-ink text-lg font-semibold tracking-tight transition-colors cursor-pointer"
            >
              <LogOut className="w-5 h-5 rtl:rotate-180" />
              {t.exit}
            </button>
          </div>
        </main>
      )}

      {/* Score View */}
      {screen === 'SCORES' && (
        <main className="relative z-10 h-full w-full flex items-center justify-center px-6 py-8">
          <div className="w-full max-w-[540px] max-h-full overflow-y-auto rounded-2xl bg-surface border border-line shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-3xl font-bold text-ink">{t.score}</h1>
              <button
                type="button"
                onClick={goHome}
                className="px-4 py-2 text-sm font-medium text-ink-muted bg-canvas hover:bg-surface-hover hover:text-ink border border-line rounded-lg transition-colors cursor-pointer"
              >
                {t.back}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-b border-line-soft py-5">
              <div>
                <p className="text-xs text-ink-muted">{t.bestScore}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                  {stats.bestScore}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{t.bestStreak}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                  {stats.bestStreak}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{t.runs}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                  {stats.totalRuns}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-ink-muted mb-3">{t.recentRuns}</p>
              {stats.recentRuns.length === 0 ? (
                <p className="text-sm text-ink-subtle py-4 text-center">{t.noRunsYet}</p>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {stats.recentRuns.map((run, idx) => (
                    <li
                      key={run.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm tabular-nums"
                    >
                      <span className="text-ink-muted font-mono">
                        #{idx + 1} · {run.playedAt}
                      </span>
                      <span className="text-ink-muted font-mono">
                        {t.fixedCountLabel(run.fixedCount, run.totalBugs)}
                      </span>
                      <span className="text-ink font-mono font-semibold">{run.score}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {stats.totalRuns > 0 ? (
                confirmClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetScores}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-rose hover:bg-rose-hover rounded-lg transition-colors cursor-pointer"
                    >
                      {t.confirmClear}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3.5 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    {t.clearScores}
                  </button>
                )
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={startRun}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current rtl:rotate-180" />
                {hasResumeProgress
                  ? t.continueRun(savedProgress.levelIndex + 1, totalBugs)
                  : t.play}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* All Bugs Fixed View */}
      {screen === 'GAME_OVER' && lastSummary && (
        <main className="relative z-10 h-full w-full flex items-center justify-center px-6">
          <div className="w-full max-w-[440px] rounded-2xl bg-surface border border-line shadow-sm p-8 text-center space-y-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-surface-hover text-ochre-soft mx-auto">
              {lastSummary.isNewBest ? (
                <Trophy className="w-7 h-7" />
              ) : (
                <Award className="w-7 h-7" />
              )}
            </div>

            <div>
              <p className="text-sm text-ink-muted">
                {lastSummary.isNewBest ? t.newBestScore : t.allBugsFixed}
              </p>
              <h1 className="font-display text-4xl font-bold text-ink mt-1 tabular-nums">
                {lastSummary.score}
              </h1>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-b border-line-soft py-4 tabular-nums">
              <div>
                <p className="text-xs text-ink-muted">{t.fixed}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink">
                  {lastSummary.fixedCount}/{lastSummary.totalBugs}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{t.hints}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink">
                  {lastSummary.hintsUsed}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{t.streak}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink">
                  {lastSummary.maxStreak}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={restartRun}
                className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.playAgain}
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={openScores}
                  className="h-11 rounded-xl bg-canvas hover:bg-surface-hover border border-line text-ink text-sm font-medium transition-colors cursor-pointer"
                >
                  {t.score}
                </button>
                <button
                  type="button"
                  onClick={goHome}
                  className="h-11 rounded-xl bg-transparent hover:bg-surface-hover border border-line text-ink-muted hover:text-ink text-sm font-medium transition-colors cursor-pointer"
                >
                  {t.home}
                </button>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* Exit Screen */}
      {screen === 'EXITED' && (
        <main className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center gap-6">
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-ink">
            {t.thanksForPlaying}
          </h1>
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center justify-center gap-2 px-7 h-12 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer"
          >
            {t.backToHome}
          </button>
        </main>
      )}

      {showAuthModal && (
        <AuthModal
          language={stats.language}
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}
