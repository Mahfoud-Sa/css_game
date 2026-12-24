/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Award, Languages, LogOut, Play, RotateCcw, Trophy } from 'lucide-react';
import { BugGame } from './components/BugGame';
import { playButtonClick } from './lib/audio';
import { TRANSLATIONS } from './lib/i18n';
import {
  DEFAULT_STATS,
  GameStats,
  RunSummary,
  loadGameStats,
  saveGameStats,
} from './lib/runnerTypes';

type Screen = 'TITLE_MENU' | 'PLAYING' | 'SCORES' | 'GAME_OVER' | 'EXITED';

export default function App() {
  const [screen, setScreen] = useState<Screen>('TITLE_MENU');
  const [isPaused, setIsPaused] = useState(false);
  const [runKey, setRunKey] = useState(1);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [stats, setStats] = useState<GameStats>(loadGameStats);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    saveGameStats(stats);
  }, [stats]);

  useEffect(() => {
    document.documentElement.lang = stats.language;
    document.documentElement.dir = stats.language === 'ar' ? 'rtl' : 'ltr';
  }, [stats.language]);

  const t = TRANSLATIONS[stats.language];

  const startRun = () => {
    playButtonClick(stats.soundEnabled);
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

  const handleGameOver = useCallback((summary: RunSummary) => {
    setLastSummary(summary);
    setIsPaused(false);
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
    setScreen('GAME_OVER');
  }, []);

  const handleResetScores = () => {
    setStats({
      ...DEFAULT_STATS,
      soundEnabled: stats.soundEnabled,
      language: stats.language,
    });
    setConfirmClear(false);
  };

  if (screen === 'PLAYING') {
    return (
      <BugGame
        key={runKey}
        bestScore={stats.bestScore}
        soundEnabled={stats.soundEnabled}
        language={stats.language}
        isPaused={isPaused}
        onTogglePause={handleTogglePause}
        onToggleSound={handleToggleSound}
        onToggleLanguage={handleToggleLanguage}
        onRestart={startRun}
        onGoHome={goHome}
        onGameOver={handleGameOver}
      />
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-white select-none">
      {/* Subtle animated backdrop */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="animate-grid-drift absolute inset-y-0 left-0 right-[-40px]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.06) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-slate-800" />
        <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-slate-800" />
        <div className="animate-wall-1 absolute inset-y-0 left-0 w-12 flex flex-col justify-between py-8 opacity-40">
          <div className="h-[28%] rounded-lg bg-slate-800 border border-slate-700" />
          <div className="h-[28%] rounded-lg bg-slate-800 border border-slate-700" />
        </div>
        <div className="animate-wall-2 absolute inset-y-0 left-0 w-14 flex flex-col justify-start pt-8 opacity-35">
          <div className="h-[18%] rounded-b-lg bg-slate-800 border-b-4 border-amber-500/70" />
          <div className="mt-auto mb-8 h-[28%] rounded-lg bg-slate-800 border border-slate-700" />
        </div>
        <div className="animate-runner-bob absolute left-[12%] top-1/2 -mt-7 w-14 h-14 rounded-xl bg-blue-700/80 border-2 border-blue-500/60 flex items-center justify-center font-mono text-xs font-bold text-white/90 opacity-60">
          CSS
        </div>
        <div className="absolute inset-0 bg-slate-950/60" />
      </div>

      {/* Minimal Language Toggle (AR / EN) */}
      <button
        type="button"
        onClick={handleToggleLanguage}
        aria-label={t.switchLanguageAria}
        className="absolute top-5 end-5 z-20 inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Languages className="w-4 h-4 text-blue-300" aria-hidden="true" />
        <span dir="ltr">{stats.language === 'en' ? 'EN · العربية' : 'العربية · EN'}</span>
      </button>

      {/* Home Menu: Strictly Play, Score, Exit */}
      {screen === 'TITLE_MENU' && (
        <main className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6">
          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white mb-12 text-center">
            Launchpad
          </h1>

          <div className="flex flex-col gap-4 w-full max-w-[260px]">
            <button
              type="button"
              onClick={startRun}
              className="inline-flex items-center justify-center gap-3 w-full h-14 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-lg font-semibold tracking-tight transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current rtl:rotate-180" />
              {t.play}
            </button>

            <button
              type="button"
              onClick={openScores}
              className="inline-flex items-center justify-center gap-3 w-full h-14 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-lg font-semibold tracking-tight transition-colors cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-amber-400" />
              {t.score}
            </button>

            <button
              type="button"
              onClick={handleExit}
              className="inline-flex items-center justify-center gap-3 w-full h-14 rounded-xl bg-transparent hover:bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white text-lg font-semibold tracking-tight transition-colors cursor-pointer"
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
          <div className="w-full max-w-[540px] max-h-full overflow-y-auto rounded-2xl bg-slate-900/95 border border-slate-700 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-3xl font-bold text-white">{t.score}</h1>
              <button
                type="button"
                onClick={goHome}
                className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                {t.back}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-b border-slate-800 py-5">
              <div>
                <p className="text-xs text-slate-400">{t.bestScore}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  {stats.bestScore}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">{t.bestStreak}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  {stats.bestStreak}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">{t.runs}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  {stats.totalRuns}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400 mb-3">{t.recentRuns}</p>
              {stats.recentRuns.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">{t.noRunsYet}</p>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {stats.recentRuns.map((run, idx) => (
                    <li
                      key={run.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm tabular-nums"
                    >
                      <span className="text-slate-400 font-mono">
                        #{idx + 1} · {run.playedAt}
                      </span>
                      <span className="text-slate-300 font-mono">
                        {t.fixedCountLabel(run.fixedCount, run.totalBugs)}
                      </span>
                      <span className="text-white font-mono font-semibold">{run.score}</span>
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
                      className="px-3.5 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-600 rounded-lg transition-colors cursor-pointer"
                    >
                      {t.confirmClear}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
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
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-600 rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current rtl:rotate-180" />
                {t.play}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* All Bugs Fixed View */}
      {screen === 'GAME_OVER' && lastSummary && (
        <main className="relative z-10 h-full w-full flex items-center justify-center px-6">
          <div className="w-full max-w-[440px] rounded-2xl bg-slate-900/95 border border-slate-700 p-8 text-center space-y-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-800 text-amber-400 mx-auto">
              {lastSummary.isNewBest ? (
                <Trophy className="w-7 h-7" />
              ) : (
                <Award className="w-7 h-7" />
              )}
            </div>

            <div>
              <p className="text-sm text-slate-400">
                {lastSummary.isNewBest ? t.newBestScore : t.allBugsFixed}
              </p>
              <h1 className="font-display text-4xl font-bold text-white mt-1 tabular-nums">
                {lastSummary.score}
              </h1>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-b border-slate-800 py-4 tabular-nums">
              <div>
                <p className="text-xs text-slate-400">{t.fixed}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white">
                  {lastSummary.fixedCount}/{lastSummary.totalBugs}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">{t.hints}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white">
                  {lastSummary.hintsUsed}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">{t.streak}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white">
                  {lastSummary.maxStreak}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={startRun}
                className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.playAgain}
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={openScores}
                  className="h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {t.score}
                </button>
                <button
                  type="button"
                  onClick={goHome}
                  className="h-11 rounded-xl bg-transparent hover:bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium transition-colors cursor-pointer"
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
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">
            {t.thanksForPlaying}
          </h1>
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center justify-center gap-2 px-7 h-12 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-semibold transition-colors cursor-pointer"
          >
            {t.backToHome}
          </button>
        </main>
      )}
    </div>
  );
}
