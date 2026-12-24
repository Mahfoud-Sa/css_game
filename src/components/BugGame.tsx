import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Crosshair,
  HelpCircle,
  Home,
  Languages,
  Lock,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  playBugFixed,
  playButtonClick,
  playHintTone,
  playIncorrectAttempt,
  playLevelComplete,
  playResetTone,
  playStepComplete,
  playVictory,
} from '../lib/audio';
import {
  BUG_LEVELS,
  buildFullFileCode,
  buildPreviewSrcDoc,
  getFocusRange,
  getTargetLineOffsets,
} from '../lib/bugLevels';
import { Language, TRANSLATIONS } from '../lib/i18n';
import { RunSummary } from '../lib/runnerTypes';

type EditorPosition = 'left' | 'right' | 'top' | 'bottom';

const EDITOR_POSITION_STORAGE_KEY = 'launchpad_editor_position_v1';

const LAYOUT_OPTIONS: Array<{
  id: EditorPosition;
  Icon: typeof PanelRight;
}> = [
  { id: 'left', Icon: PanelLeft },
  { id: 'right', Icon: PanelRight },
  { id: 'top', Icon: PanelTop },
  { id: 'bottom', Icon: PanelBottom },
];

function loadEditorPosition(): EditorPosition {
  if (typeof window === 'undefined') return 'right';
  try {
    const saved = window.localStorage.getItem(EDITOR_POSITION_STORAGE_KEY);
    if (saved === 'left' || saved === 'right' || saved === 'top' || saved === 'bottom') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'right';
}

interface BugGameProps {
  bestScore: number;
  soundEnabled: boolean;
  language: Language;
  isPaused: boolean;
  onTogglePause: () => void;
  onToggleSound: () => void;
  onToggleLanguage: () => void;
  onRestart: () => void;
  onGoHome: () => void;
  onGameOver: (summary: RunSummary) => void;
}

export function BugGame({
  bestScore,
  soundEnabled,
  language,
  isPaused,
  onTogglePause,
  onToggleSound,
  onToggleLanguage,
  onRestart,
  onGoHome,
  onGameOver,
}: BugGameProps) {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';
  const uiDir = isRtl ? 'rtl' : 'ltr';

  const [levelIndex, setLevelIndex] = useState(0);
  const currentLevel = BUG_LEVELS[levelIndex];
  const levelText = t.levels[currentLevel.id];
  const totalBugs = BUG_LEVELS.length;

  const [activeTab, setActiveTab] = useState<'html' | 'css'>(currentLevel.focusFile);
  const [editorView, setEditorView] = useState<'focus' | 'full'>('focus');
  const [editorPosition, setEditorPosition] = useState<EditorPosition>(() => loadEditorPosition());
  const [editableBlock, setEditableBlock] = useState<string>(
    () => getFocusRange(currentLevel).editable
  );
  const [stepResults, setStepResults] = useState<boolean[]>(() =>
    currentLevel.steps.map(() => false)
  );
  const [isFixed, setIsFixed] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [attemptRemaining, setAttemptRemaining] = useState<number | null>(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [fixedCount, setFixedCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const focusSectionRef = useRef<HTMLDivElement>(null);
  const scoredCurrentRef = useRef(false);
  const hintUsedCurrentRef = useRef(false);
  const prevStepsRef = useRef<boolean[]>(currentLevel.steps.map(() => false));
  const levelIndexRef = useRef(levelIndex);

  useEffect(() => {
    levelIndexRef.current = levelIndex;
  }, [levelIndex]);

  const focusRange = useMemo(() => getFocusRange(currentLevel), [currentLevel]);

  const { html: htmlCode, css: cssCode } = useMemo(
    () => buildFullFileCode(currentLevel, editableBlock),
    [currentLevel, editableBlock]
  );

  const targetLineOffsets = useMemo(
    () => getTargetLineOffsets(currentLevel, editableBlock),
    [currentLevel, editableBlock]
  );

  const targetLineSet = useMemo(() => new Set(targetLineOffsets), [targetLineOffsets]);
  const primaryTargetLine = focusRange.startLine + (targetLineOffsets[0] ?? 0);

  // Reset editor state cleanly when moving to a new bug level
  const loadLevel = useCallback((idx: number) => {
    const level = BUG_LEVELS[idx];
    const nextRange = getFocusRange(level);
    setLevelIndex(idx);
    setActiveTab(level.focusFile);
    setEditorView('focus');
    setEditableBlock(nextRange.editable);
    const emptySteps = level.steps.map(() => false);
    setStepResults(emptySteps);
    prevStepsRef.current = emptySteps;
    setIsFixed(false);
    setHintShown(false);
    setAttemptRemaining(null);
    scoredCurrentRef.current = false;
    hintUsedCurrentRef.current = false;
  }, []);

  const srcDoc = useMemo(() => buildPreviewSrcDoc(htmlCode, cssCode), [htmlCode, cssCode]);

  // Evaluate real computed DOM inside the sandboxed preview iframe on load
  const verifyPreview = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) return;

    const level = BUG_LEVELS[levelIndexRef.current];
    const results = level.steps.map((step) => {
      try {
        return step.check(doc, htmlCode, cssCode);
      } catch {
        return false;
      }
    });

    const prevResults = prevStepsRef.current;
    const allPassed = results.length > 0 && results.every(Boolean);
    const prevAllPassed = prevResults.length > 0 && prevResults.every(Boolean);

    // Individual step tick sound (only when not completing the whole bug at once)
    if (!allPassed) {
      const newlyPassedIndex = results.findIndex((passed, idx) => passed && !prevResults[idx]);
      if (newlyPassedIndex !== -1) {
        playStepComplete(soundEnabled, newlyPassedIndex);
        setAttemptRemaining(null);
      } else if (prevAllPassed) {
        // Regressed a previously completed fix
        playIncorrectAttempt(soundEnabled);
      }
    }

    prevStepsRef.current = results;
    setStepResults(results);

    if (allPassed) {
      setIsFixed(true);
      setAttemptRemaining(null);
      if (!scoredCurrentRef.current) {
        scoredCurrentRef.current = true;

        const base = level.difficulty === 'Medium' ? 250 : 200;
        const penalty = hintUsedCurrentRef.current ? 50 : 0;
        const earned = Math.max(100, base - penalty);
        const nextStreak = streak + 1;

        setScore((s) => s + earned);
        setStreak(nextStreak);
        setMaxStreak((m) => Math.max(m, nextStreak));
        setFixedCount((c) => c + 1);

        if (levelIndexRef.current + 1 >= totalBugs) {
          playVictory(soundEnabled);
        } else {
          playBugFixed(soundEnabled, nextStreak);
        }
      }
    } else {
      setIsFixed(false);
    }
  }, [cssCode, htmlCode, soundEnabled, streak, totalBugs]);

  const handleResetLevel = () => {
    playResetTone(soundEnabled);
    setEditableBlock(getFocusRange(currentLevel).editable);
    setActiveTab(currentLevel.focusFile);
    setAttemptRemaining(null);
    setIsFixed(false);
  };

  const selectTargetInEditor = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const search = currentLevel.focusSearchText;
    const foundIdx = editableBlock.indexOf(search);
    if (foundIdx !== -1) {
      el.setSelectionRange(foundIdx, foundIdx + search.length);
      return;
    }
    const lineIdx = targetLineOffsets[0] ?? 0;
    const lines = editableBlock.split('\n');
    let start = 0;
    for (let i = 0; i < lineIdx && i < lines.length; i += 1) {
      start += lines[i].length + 1;
    }
    const end = start + (lines[lineIdx]?.length ?? 0);
    el.setSelectionRange(start, end);
  }, [currentLevel.focusSearchText, editableBlock, targetLineOffsets]);

  const handleJumpToBug = useCallback(() => {
    playButtonClick(soundEnabled);
    setActiveTab(currentLevel.focusFile);
    window.requestAnimationFrame(() => {
      focusSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      selectTargetInEditor();
    });
  }, [currentLevel.focusFile, selectTargetInEditor, soundEnabled]);

  const handleSwitchEditorView = (nextView: 'focus' | 'full') => {
    setEditorView(nextView);
    setActiveTab(currentLevel.focusFile);
    if (nextView === 'full') {
      window.requestAnimationFrame(() => {
        focusSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  };

  const handleShowHint = () => {
    if (hintShown) return;
    playHintTone(soundEnabled);
    setHintShown(true);
    if (!hintUsedCurrentRef.current) {
      hintUsedCurrentRef.current = true;
      setHintsUsed((h) => h + 1);
    }
  };

  const handleCheckFixAttempt = () => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) return;

    const results = currentLevel.steps.map((step) => {
      try {
        return step.check(doc, htmlCode, cssCode);
      } catch {
        return false;
      }
    });

    const passedCount = results.filter(Boolean).length;
    setStepResults(results);
    prevStepsRef.current = results;

    if (passedCount === currentLevel.steps.length) {
      verifyPreview();
    } else {
      playIncorrectAttempt(soundEnabled);
      setAttemptRemaining(currentLevel.steps.length - passedCount);
    }
  };

  const handleNextBug = useCallback(() => {
    if (!isFixed) return;
    if (levelIndex + 1 >= totalBugs) {
      playVictory(soundEnabled);
      onGameOver({
        score,
        fixedCount,
        totalBugs,
        hintsUsed,
        maxStreak,
        isNewBest: score > bestScore,
      });
    } else {
      playLevelComplete(soundEnabled);
      loadLevel(levelIndex + 1);
    }
  }, [bestScore, fixedCount, hintsUsed, isFixed, levelIndex, loadLevel, maxStreak, onGameOver, score, soundEnabled, totalBugs]);

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${editableBlock.slice(0, start)}  ${editableBlock.slice(end)}`;
      setEditableBlock(next);
      window.requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable);

      if (e.key === 'Escape') {
        if (isTyping) {
          target.blur();
        } else {
          onTogglePause();
        }
        return;
      }
      if (!isTyping && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        onTogglePause();
        return;
      }
      if (!isTyping && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        if (!soundEnabled) {
          playButtonClick(true);
        }
        onToggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onTogglePause, onToggleSound, soundEnabled]);

  const handleSoundToggle = () => {
    if (!soundEnabled) {
      playButtonClick(true);
    }
    onToggleSound();
  };

  const progressRatio = ((levelIndex + (isFixed ? 1 : 0)) / totalBugs) * 100;
  const focusFileName = currentLevel.focusFile === 'html' ? 'index.html' : 'styles.css';
  const activeFileName = activeTab === 'html' ? 'index.html' : 'styles.css';
  const isViewingBugFile = activeTab === currentLevel.focusFile;
  const isStacked = editorPosition === 'top' || editorPosition === 'bottom';
  const isEditorFirst = editorPosition === 'left' || editorPosition === 'top';
  const firstPaneDivider = isStacked
    ? 'border-b border-slate-800'
    : 'border-b lg:border-b-0 lg:border-r border-slate-800';
  const previewSectionClass = [
    'flex flex-col min-w-0 p-3 sm:p-4 bg-slate-950',
    isEditorFirst ? 'order-2' : `order-1 ${firstPaneDivider}`,
    isStacked ? 'flex-1 min-h-[240px]' : 'min-h-[340px] lg:min-h-0 lg:flex-[7]',
  ].join(' ');
  const editorSectionClass = [
    'flex flex-col min-w-0 bg-slate-950',
    isEditorFirst ? `order-1 ${firstPaneDivider}` : 'order-2',
    isStacked ? 'flex-[1.15] min-h-[300px]' : 'min-h-[380px] lg:min-h-0 lg:flex-[5]',
  ].join(' ');
  const editableLines = useMemo(() => editableBlock.split('\n'), [editableBlock]);
  const currentEndLine = focusRange.startLine + editableLines.length - 1;
  const prefixLines = useMemo(
    () =>
      focusRange.prefix.length === 0 ? [] : focusRange.prefix.replace(/\n$/, '').split('\n'),
    [focusRange.prefix]
  );
  const suffixLines = useMemo(
    () =>
      focusRange.suffix.length === 0 ? [] : focusRange.suffix.replace(/^\n/, '').split('\n'),
    [focusRange.suffix]
  );
  const readOnlyOtherLines = useMemo(
    () => (activeTab === 'html' ? htmlCode : cssCode).split('\n'),
    [activeTab, cssCode, htmlCode]
  );

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 text-white flex flex-col">
      {/* Slim Top HUD */}
      <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm tabular-nums min-w-0">
          <span className="font-mono font-semibold text-white whitespace-nowrap">
            {t.bugCounter(levelIndex + 1, totalBugs)}
          </span>
          <div className="whitespace-nowrap">
            <span className="text-slate-400">{t.scoreLabel} </span>
            <span className="font-mono font-semibold text-white">{score}</span>
          </div>
          <div className="hidden sm:block whitespace-nowrap text-slate-400">
            {t.topics[currentLevel.topic]} · {t.difficulties[currentLevel.difficulty]}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.switchLanguageAria}
            title={t.switchLanguageAria}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <Languages className="w-4 h-4 shrink-0 text-blue-300" aria-hidden="true" />
            <span dir="ltr">{language === 'en' ? 'AR' : 'EN'}</span>
          </button>
          <span className="sr-only" role="status" aria-live="polite">
            {soundEnabled ? t.soundEnabledSr : t.soundMutedSr}
          </span>
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? t.soundOnAria : t.soundOffAria}
            title={soundEnabled ? t.soundOnTitle : t.soundOffTitle}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-2.5 sm:px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
              soundEnabled
                ? 'bg-blue-950/80 border-blue-600/80 text-blue-100 hover:bg-blue-900/80'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 shrink-0 text-blue-300" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 shrink-0 text-slate-400" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? t.soundOn : t.muted}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonClick(soundEnabled);
              onTogglePause();
            }}
            aria-label={isPaused ? t.resumeAria : t.pauseAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isPaused ? <Play className="w-4 h-4 rtl:rotate-180" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onGoHome}
            aria-label={t.menuAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Progress Strip */}
      <div className="h-1 w-full bg-slate-900 shrink-0 overflow-hidden">
        <div
          className="h-full bg-blue-600 transition-transform duration-300 origin-left rtl:origin-right"
          style={{ transform: `scaleX(${progressRatio / 100})` }}
        />
      </div>

      {/* Bug Report Strip */}
      <div className="shrink-0 px-4 sm:px-6 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
            {String(currentLevel.id).padStart(2, '0')}. {levelText.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-snug">
            {levelText.report}
          </p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="sr-only" role="status" aria-live="polite">
            {t.layoutAnnounce(editorPosition)}
          </span>
          <div
            dir="ltr"
            role="group"
            aria-label={t.layoutGroupAria}
            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-950 p-0.5 shrink-0"
          >
            <span className="hidden md:inline px-2 text-[11px] font-medium text-slate-400 whitespace-nowrap">
              {t.editorLabel}
            </span>
            {LAYOUT_OPTIONS.map(({ id, Icon }) => {
              const isActive = editorPosition === id;
              const posLabel = t.editorPositions[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playButtonClick(soundEnabled);
                    setEditorPosition(id);
                    try {
                      window.localStorage.setItem(EDITOR_POSITION_STORAGE_KEY, id);
                    } catch {
                      // Ignore storage access errors
                    }
                  }}
                  aria-pressed={isActive}
                  aria-label={posLabel}
                  title={posLabel}
                  className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-400 ${
                    isActive
                      ? 'bg-blue-900/80 text-blue-100'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
              isFixed ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {isFixed ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {isFixed ? t.bugFixed : t.needsFix}
          </span>
        </div>
      </div>

      {/* Split Workspace: Keep physical LTR so Left/Right layout buttons always match screen sides */}
      <main
        dir="ltr"
        className={
          isStacked
            ? 'flex-1 min-h-0 flex flex-col overflow-y-auto'
            : 'flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden'
        }
      >
            {/* Real-World Side Project Live Preview */}
            <section className={previewSectionClass}>
              <div className="flex-1 min-h-0 flex flex-col rounded-xl overflow-hidden border border-slate-700 bg-white">
                {/* Fake Mini Browser Chrome */}
                <div className="h-9 shrink-0 px-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  </div>
                  <span className="font-mono text-[11px] text-slate-600 truncate">
                    {currentLevel.siteUrl}
                  </span>
                  <span
                    className={`text-[11px] font-semibold whitespace-nowrap ${
                      isFixed ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {isFixed ? t.fixedShort : t.buggyShort}
                  </span>
                </div>

                <iframe
                  ref={iframeRef}
                  title={`Live preview for ${currentLevel.title}`}
                  srcDoc={srcDoc}
                  sandbox="allow-same-origin"
                  onLoad={verifyPreview}
                  className={
                    isStacked
                      ? 'w-full flex-1 min-h-[180px] bg-slate-50 border-0'
                      : 'w-full flex-1 min-h-[280px] lg:min-h-0 bg-slate-50 border-0'
                  }
                />
              </div>
            </section>

            {/* HTML / CSS Side Code Editor + Simple Steps */}
            <section className={editorSectionClass}>
          {/* Editor Tabs & Actions */}
          <div
            dir={uiDir}
            className="h-11 shrink-0 px-3 sm:px-4 border-b border-slate-800 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1 min-w-0" role="tablist" aria-label={t.codeFilesAria}>
              {(['html', 'css'] as const).map((tab) => {
                const isActive = activeTab === tab;
                const hasBug = currentLevel.focusFile === tab;
                const label = tab === 'html' ? 'index.html' : 'styles.css';
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab)}
                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-slate-800 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span dir="ltr">{label}</span>
                    {hasBug && (
                      <span
                        className={`font-sans text-[10px] font-semibold ${
                          isFixed ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {isFixed ? t.fixedTab : t.bugHere}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleShowHint}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-300 bg-slate-900 border border-slate-700 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                {t.hint}
              </button>
              <button
                type="button"
                onClick={handleResetLevel}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-700 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t.reset}
              </button>
            </div>
          </div>

          {/* Direct Target Bar */}
          <div
            dir={uiDir}
            className="shrink-0 px-3 sm:px-4 py-2.5 bg-slate-900/95 border-b border-slate-800 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-[11px] sm:text-xs text-slate-300 tabular-nums min-w-0 truncate">
                <span className="text-slate-400">{t.editLabel} </span>
                <span
                  dir="ltr"
                  className={`inline-block font-mono font-semibold ${
                    isFixed ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {currentLevel.focusSelector}
                </span>
                <span className="text-slate-500"> · </span>
                <span className="font-mono text-slate-200">{t.lineLabel(primaryTargetLine)}</span>
                <span className="hidden sm:inline text-slate-500"> · </span>
                <span dir="ltr" className="hidden sm:inline font-mono text-slate-400">
                  {focusFileName}
                </span>
              </p>

              <div
                role="group"
                aria-label={t.editorViewGroupAria}
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-950 p-0.5 shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={editorView === 'focus'}
                  onClick={() => handleSwitchEditorView('focus')}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                    editorView === 'focus'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.focusBug}
                </button>
                <button
                  type="button"
                  aria-pressed={editorView === 'full'}
                  onClick={() => handleSwitchEditorView('full')}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                    editorView === 'full'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.fullFile}
                </button>
              </div>
            </div>

            <div className="flex items-start justify-between gap-3">
              <p className="text-xs text-slate-200 leading-snug">
                {isFixed ? t.resolvedMsg : levelText.focusInstruction}
              </p>
              <button
                type="button"
                onClick={handleJumpToBug}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-200 bg-blue-950/70 border border-blue-700/70 rounded-md hover:bg-blue-900/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Crosshair className="w-3 h-3" aria-hidden="true" />
                {t.jumpToBug}
              </button>
            </div>
          </div>

          {/* Guided Code Editor Body (strictly LTR so HTML/CSS code and line numbers never scramble) */}
          <div
            dir="ltr"
            className="flex-1 min-h-[210px] overflow-auto bg-[#0B1120] font-mono text-xs sm:text-[13px] leading-6"
          >
            {!isViewingBugFile ? (
              <div className="min-h-full flex flex-col">
                <div
                  dir={uiDir}
                  className="px-3 sm:px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between gap-2 font-sans"
                >
                  <span className="text-xs text-slate-300">{t.readOnlyView(activeFileName)}</span>
                  <button
                    type="button"
                    onClick={handleJumpToBug}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.openFile(focusFileName)}
                  </button>
                </div>
                <div className="flex py-3">
                  <div
                    aria-hidden="true"
                    className="select-none shrink-0 pl-3 pr-3 text-right text-slate-600 border-r border-slate-800/80 tabular-nums"
                  >
                    {readOnlyOtherLines.map((_, idx) => (
                      <div key={idx}>{idx + 1}</div>
                    ))}
                  </div>
                  <pre className="flex-1 min-w-0 px-3 text-slate-400 whitespace-pre overflow-x-auto">
                    {readOnlyOtherLines.join('\n')}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="min-h-full flex flex-col">
                {/* Locked Context Above (Full File mode) or Hidden Summary (Focus mode) */}
                {editorView === 'full' ? (
                  prefixLines.length > 0 && (
                    <div className="flex bg-slate-950/60 opacity-65 select-text">
                      <div
                        aria-hidden="true"
                        className="select-none shrink-0 w-12 py-2 pl-2 pr-2.5 text-right text-slate-600 border-r border-slate-800/80 tabular-nums"
                      >
                        {prefixLines.map((_, idx) => (
                          <div key={idx}>{idx + 1}</div>
                        ))}
                      </div>
                      <pre className="flex-1 min-w-0 py-2 px-3 text-slate-500 whitespace-pre overflow-x-auto">
                        {prefixLines.join('\n')}
                      </pre>
                    </div>
                  )
                ) : (
                  focusRange.hiddenBeforeCount > 0 && (
                    <div
                      dir={uiDir}
                      className="px-3 sm:px-4 py-2 text-[11px] font-sans text-slate-500 bg-slate-950/50 border-b border-slate-800/70"
                    >
                      {t.linesAboveHidden(focusRange.hiddenBeforeCount)}
                    </div>
                  )
                )}

                {/* Editable Highlighted Target Block */}
                <div
                  ref={focusSectionRef}
                  className={`border-y ${
                    isFixed
                      ? 'border-emerald-500/40 bg-emerald-500/[0.04]'
                      : 'border-amber-500/40 bg-amber-500/[0.04]'
                  }`}
                >
                  <div
                    dir={uiDir}
                    className={`px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 font-sans text-[11px] border-b ${
                      isFixed
                        ? 'border-emerald-500/25 bg-emerald-950/35 text-emerald-300'
                        : 'border-amber-500/25 bg-amber-950/30 text-amber-300'
                    }`}
                  >
                    <span className="font-semibold whitespace-nowrap">
                      {isFixed ? t.editedBlock : t.editThisBlock} ·{' '}
                      {t.linesRange(focusRange.startLine, currentEndLine)}
                    </span>
                    <span className="text-slate-300 whitespace-nowrap">
                      {isFixed
                        ? t.allChecksPass
                        : targetLineOffsets.length > 1
                          ? t.changeMarkedLines(targetLineOffsets.length)
                          : t.changeMarkedLine}
                    </span>
                  </div>

                  <div className="flex">
                    {/* Real Line Numbers + Target Arrow Marker */}
                    <div
                      aria-hidden="true"
                      className="select-none shrink-0 w-12 py-3 text-right border-r border-slate-800/80 tabular-nums"
                    >
                      {editableLines.map((_, idx) => {
                        const lineNum = focusRange.startLine + idx;
                        const isTarget = targetLineSet.has(idx);
                        return (
                          <div
                            key={idx}
                            className={`h-6 px-2 flex items-center justify-end gap-1 ${
                              isTarget
                                ? isFixed
                                  ? 'bg-emerald-500/15 text-emerald-300 font-bold'
                                  : 'bg-amber-500/20 text-amber-300 font-bold'
                                : 'text-slate-500'
                            }`}
                          >
                            {isTarget && (
                              <span className="text-[11px] leading-none">
                                {isFixed ? '✓' : '→'}
                              </span>
                            )}
                            <span>{lineNum}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Line-Highlight Overlay + Editable Textarea */}
                    <div className="relative flex-1 min-w-0">
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 py-3">
                        {editableLines.map((_, idx) => {
                          const isTarget = targetLineSet.has(idx);
                          return (
                            <div
                              key={idx}
                              className={`h-6 w-full ${
                                isTarget
                                  ? isFixed
                                    ? 'bg-emerald-500/10'
                                    : 'bg-amber-500/15'
                                  : ''
                              }`}
                            />
                          );
                        })}
                      </div>

                      <label htmlFor="side-code-editor" className="sr-only">
                        Edit {currentLevel.focusSelector} in {focusFileName}
                      </label>
                      <textarea
                        ref={editorRef}
                        id="side-code-editor"
                        rows={Math.max(1, editableLines.length)}
                        value={editableBlock}
                        onChange={(e) => setEditableBlock(e.target.value)}
                        onKeyDown={handleEditorKeyDown}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        className={`relative z-10 block w-full py-3 px-3 bg-transparent resize-none focus:outline-none whitespace-pre overflow-x-auto overflow-y-hidden leading-6 ${
                          currentLevel.focusFile === 'html' ? 'text-sky-200' : 'text-emerald-200'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Locked Context Below (Full File mode) or Hidden Summary (Focus mode) */}
                {editorView === 'full' ? (
                  suffixLines.length > 0 && (
                    <div className="flex bg-slate-950/60 opacity-65 select-text">
                      <div
                        aria-hidden="true"
                        className="select-none shrink-0 w-12 py-2 pl-2 pr-2.5 text-right text-slate-600 border-r border-slate-800/80 tabular-nums"
                      >
                        {suffixLines.map((_, idx) => (
                          <div key={idx}>{currentEndLine + idx + 1}</div>
                        ))}
                      </div>
                      <pre className="flex-1 min-w-0 py-2 px-3 text-slate-500 whitespace-pre overflow-x-auto">
                        {suffixLines.join('\n')}
                      </pre>
                    </div>
                  )
                ) : (
                  focusRange.hiddenAfterCount > 0 && (
                    <div
                      dir={uiDir}
                      className="px-3 sm:px-4 py-2 text-[11px] font-sans text-slate-500 bg-slate-950/50 border-t border-slate-800/70"
                    >
                      {t.linesBelowHidden(focusRange.hiddenAfterCount)} ·{' '}
                      <button
                        type="button"
                        onClick={() => handleSwitchEditorView('full')}
                        className="text-slate-300 underline underline-offset-2 hover:text-white cursor-pointer"
                      >
                        {t.viewFullFile(focusFileName)}
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Simple Steps + Hint + Locked Next Bug Bar */}
          <div
            dir={uiDir}
            className="shrink-0 p-3 sm:p-4 border-t border-slate-800 bg-slate-900/90 space-y-3"
          >
            <div>
              <p className="text-[11px] font-medium text-slate-400 mb-2">{t.simpleStepsTitle}</p>
              <ul className="space-y-1.5">
                {currentLevel.steps.map((step, idx) => {
                  const passed = stepResults[idx] ?? false;
                  const stepLabel = levelText.steps[step.id] ?? step.label;
                  return (
                    <li
                      key={step.id}
                      className={`flex items-center gap-2 text-xs sm:text-sm ${
                        passed ? 'text-emerald-300' : 'text-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border shrink-0 ${
                          passed
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : 'border-slate-600 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span className={passed ? 'line-through opacity-85' : ''}>{stepLabel}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {attemptRemaining !== null && !isFixed && (
              <p
                role="alert"
                className="text-xs text-red-200 bg-red-950/70 border border-red-700/60 rounded-lg px-3 py-2"
              >
                {t.notFixedYet(attemptRemaining)}
              </p>
            )}

            {hintShown && !isFixed && (
              <p className="text-xs text-amber-200 bg-amber-950/60 border border-amber-700/60 rounded-lg px-3 py-2">
                <span className="font-semibold">{t.hintPrefix}</span> {levelText.hint}
              </p>
            )}

            {isFixed && (
              <p className="text-xs text-emerald-200 bg-emerald-950/70 border border-emerald-700/60 rounded-lg px-3 py-2">
                <span className="font-semibold">{t.fixedPrefix}</span> {levelText.explanation}
              </p>
            )}

            {isFixed ? (
              <button
                type="button"
                onClick={handleNextBug}
                className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                {levelIndex + 1 >= totalBugs ? t.seeScore : t.nextBug}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCheckFixAttempt}
                  className="inline-flex items-center justify-center gap-2 h-11 rounded-xl text-sm font-semibold bg-blue-700 hover:bg-blue-600 text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {t.checkFix}
                </button>
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center justify-center gap-1.5 h-11 rounded-xl text-xs sm:text-sm font-semibold bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed whitespace-nowrap px-2"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  {t.nextLocked}
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Pause Overlay */}
      {isPaused && (
        <div className="absolute inset-0 z-20 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-xs w-full text-center space-y-5">
            <h2 className="font-display text-3xl font-bold text-white">{t.paused}</h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-600 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current rtl:rotate-180" />
                {t.resume}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-medium text-white bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.restart}
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {t.home}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
