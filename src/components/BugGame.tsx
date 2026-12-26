import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  HelpCircle,
  Home,
  Languages,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  User,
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
import { RunSummary, SavedProgress } from '../lib/runnerTypes';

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
  initialProgress?: SavedProgress | null;
  userDisplayName?: string | null;
  onOpenAuth?: () => void;
  onSignOut?: () => void;
  onProgressChange?: (progress: SavedProgress) => void;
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
  initialProgress,
  userDisplayName,
  onOpenAuth,
  onSignOut,
  onProgressChange,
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

  const totalBugs = BUG_LEVELS.length;
  const clampedStartIndex =
    initialProgress && initialProgress.levelIndex >= 0 && initialProgress.levelIndex < totalBugs
      ? initialProgress.levelIndex
      : 0;

  const [levelIndex, setLevelIndex] = useState(clampedStartIndex);
  const currentLevel = BUG_LEVELS[levelIndex];
  const levelText = t.levels[currentLevel.id];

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
  const [showOptions, setShowOptions] = useState(false);

  const [score, setScore] = useState(initialProgress?.score ?? 0);
  const [streak, setStreak] = useState(initialProgress?.streak ?? 0);
  const [maxStreak, setMaxStreak] = useState(initialProgress?.maxStreak ?? 0);
  const [fixedCount, setFixedCount] = useState(initialProgress?.fixedCount ?? 0);
  const [hintsUsed, setHintsUsed] = useState(initialProgress?.hintsUsed ?? 0);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const focusSectionRef = useRef<HTMLDivElement>(null);
  const optionsMenuRef = useRef<HTMLDivElement>(null);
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
      const nextIndex = levelIndex + 1;
      onProgressChange?.({
        levelIndex: nextIndex,
        score,
        streak,
        maxStreak,
        fixedCount,
        hintsUsed,
      });
      loadLevel(nextIndex);
    }
  }, [bestScore, fixedCount, hintsUsed, isFixed, levelIndex, loadLevel, maxStreak, onGameOver, onProgressChange, score, soundEnabled, streak, totalBugs]);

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
        if (showOptions) {
          setShowOptions(false);
        } else if (isTyping) {
          target.blur();
        } else {
          onTogglePause();
        }
        return;
      }
      if (!isTyping && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        setShowOptions(false);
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
  }, [onTogglePause, onToggleSound, showOptions, soundEnabled]);

  useEffect(() => {
    if (!showOptions) return;
    const onPointerDown = (e: PointerEvent) => {
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(e.target as Node)) {
        setShowOptions(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showOptions]);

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
    ? 'border-b border-line-soft'
    : 'border-b lg:border-b-0 lg:border-r border-line-soft';
  const previewSectionClass = [
    'flex flex-col min-w-0 p-3 sm:p-4 bg-canvas',
    isEditorFirst ? 'order-2' : `order-1 ${firstPaneDivider}`,
    isStacked ? 'flex-1 min-h-[240px]' : 'min-h-[340px] lg:min-h-0 lg:flex-[7]',
  ].join(' ');
  const editorSectionClass = [
    'flex flex-col min-w-0 bg-canvas',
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
    <div className="h-dvh w-full overflow-hidden bg-canvas text-ink flex flex-col">
      {/* Minimal Top Bar */}
      <header className="relative z-30 h-12 shrink-0 px-4 sm:px-6 border-b border-line-soft bg-canvas flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0">
            {String(levelIndex + 1).padStart(2, '0')}/{totalBugs}
          </span>
          <span aria-hidden="true" className="text-line">
            ·
          </span>
          <h1 className="font-display text-sm sm:text-base font-semibold text-ink truncate">
            {levelText.title}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="sr-only" role="status" aria-live="polite">
            {soundEnabled ? t.soundEnabledSr : t.soundMutedSr}
          </span>
          <span className="sr-only" role="status" aria-live="polite">
            {t.layoutAnnounce(editorPosition)}
          </span>

          <button
            type="button"
            onClick={() => {
              playButtonClick(soundEnabled);
              setShowOptions(false);
              onTogglePause();
            }}
            aria-label={isPaused ? t.resumeAria : t.pauseAria}
            title={isPaused ? t.resumeAria : t.pauseAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink transition-colors cursor-pointer shrink-0"
          >
            {isPaused ? <Play className="w-4 h-4 rtl:rotate-180" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? t.soundOnAria : t.soundOffAria}
            title={soundEnabled ? t.soundOnTitle : t.soundOffTitle}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer shrink-0 ${
              soundEnabled
                ? 'text-accent-soft hover:bg-surface-hover hover:text-ink'
                : 'text-ink-subtle hover:bg-surface-hover hover:text-ink-muted'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <div ref={optionsMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                playButtonClick(soundEnabled);
                setShowOptions((prev) => !prev);
              }}
              aria-expanded={showOptions}
              aria-haspopup="menu"
              aria-label={t.optionsAria}
              title={t.optionsAria}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer shrink-0 ${
                showOptions
                  ? 'bg-surface-hover text-ink'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>

            {showOptions && (
              <div
                dir={uiDir}
                role="menu"
                aria-label={t.optionsAria}
                className="absolute end-0 mt-2 w-60 rounded-xl border border-line bg-surface shadow-lg p-3 space-y-3"
              >
                {/* Language */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleLanguage();
                    setShowOptions(false);
                  }}
                  className="flex items-center justify-between w-full px-2.5 py-2 rounded-lg text-xs font-medium text-ink hover:bg-surface-hover transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Languages className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                    {language === 'en' ? 'العربية' : 'English'}
                  </span>
                  <span dir="ltr" className="font-mono text-[11px] text-ink-muted">
                    {language === 'en' ? 'AR' : 'EN'}
                  </span>
                </button>

                {/* Editor Position */}
                <div className="space-y-1.5 border-t border-line-soft pt-2.5">
                  <div className="px-2.5 text-[11px] text-ink-muted">{t.editorLabel}</div>
                  <div
                    dir="ltr"
                    role="group"
                    aria-label={t.layoutGroupAria}
                    className="grid grid-cols-4 gap-1 px-1"
                  >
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
                          className={`inline-flex items-center justify-center h-9 rounded-lg transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-accent/12 text-accent'
                              : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* View Mode */}
                <div className="space-y-1.5 border-t border-line-soft pt-2.5">
                  <div className="px-2.5 text-[11px] text-ink-muted">{t.viewModeLabel}</div>
                  <div
                    role="group"
                    aria-label={t.editorViewGroupAria}
                    className="grid grid-cols-2 gap-1 px-1"
                  >
                    <button
                      type="button"
                      aria-pressed={editorView === 'focus'}
                      onClick={() => {
                        handleSwitchEditorView('focus');
                        setShowOptions(false);
                      }}
                      className={`px-2 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        editorView === 'focus'
                          ? 'bg-surface-hover text-ink'
                          : 'text-ink-muted hover:bg-surface-hover/60 hover:text-ink'
                      }`}
                    >
                      {t.focusBug}
                    </button>
                    <button
                      type="button"
                      aria-pressed={editorView === 'full'}
                      onClick={() => {
                        handleSwitchEditorView('full');
                        setShowOptions(false);
                      }}
                      className={`px-2 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        editorView === 'full'
                          ? 'bg-surface-hover text-ink'
                          : 'text-ink-muted hover:bg-surface-hover/60 hover:text-ink'
                      }`}
                    >
                      {t.fullFile}
                    </button>
                  </div>
                </div>

                {/* Account */}
                {(onOpenAuth || onSignOut) && (
                  <div className="border-t border-line-soft pt-2">
                    {userDisplayName && onSignOut ? (
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink truncate">
                          <User className="w-3.5 h-3.5 text-accent-soft shrink-0" aria-hidden="true" />
                          <span className="truncate">{userDisplayName}</span>
                        </span>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowOptions(false);
                            onSignOut();
                          }}
                          className="text-[11px] font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer shrink-0"
                        >
                          {t.signOut}
                        </button>
                      </div>
                    ) : onOpenAuth ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowOptions(false);
                          onOpenAuth();
                        }}
                        className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-accent-soft hover:bg-surface-hover transition-colors cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.signIn}
                      </button>
                    ) : null}
                  </div>
                )}

                {/* Reset & Home */}
                <div className="border-t border-line-soft pt-2 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleResetLevel();
                      setShowOptions(false);
                    }}
                    className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-ink hover:bg-surface-hover transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    {t.reset}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowOptions(false);
                      onGoHome();
                    }}
                    className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-ink hover:bg-surface-hover transition-colors cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    {t.home}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hairline Progress Bar */}
      <div className="h-0.5 w-full bg-line-soft shrink-0 overflow-hidden">
        <div
          className="h-full bg-accent-soft transition-transform duration-300 origin-left rtl:origin-right"
          style={{ transform: `scaleX(${progressRatio / 100})` }}
        />
      </div>

      {/* Focused Split Workspace: Live Preview + Code Editor */}
      <main
        dir="ltr"
        className={
          isStacked
            ? 'flex-1 min-h-0 w-full max-w-[1920px] mx-auto flex flex-col overflow-y-auto min-[1921px]:border-x min-[1921px]:border-line-soft'
            : 'flex-1 min-h-0 w-full max-w-[1920px] mx-auto flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-[1921px]:border-x min-[1921px]:border-line-soft'
        }
      >
        {/* Live Preview */}
        <section className={previewSectionClass}>
          <div className="flex-1 min-h-0 flex flex-col rounded-xl overflow-hidden border border-line bg-white shadow-xs">
            <div className="h-8 shrink-0 px-3 bg-[#f7f9fb] border-b border-line-soft flex items-center gap-3">
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[#d8dee6]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#d8dee6]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#d8dee6]" />
              </div>
              <span className="font-mono text-[11px] text-ink-subtle truncate">
                {currentLevel.siteUrl}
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
                  ? 'w-full flex-1 min-h-[180px] bg-white border-0'
                  : 'w-full flex-1 min-h-[280px] lg:min-h-0 bg-white border-0'
              }
            />
          </div>
        </section>

        {/* Focused Code Editor */}
        <section className={editorSectionClass}>
          {/* Slim Tabs + Hint */}
          <div
            dir={uiDir}
            className="h-10 shrink-0 px-3 sm:px-4 border-b border-line-soft flex items-center justify-between gap-2"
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
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-surface-hover text-ink font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span dir="ltr">{label}</span>
                    {hasBug &&
                      (isFixed ? (
                        <Check
                          className="w-3.5 h-3.5 text-sage-soft shrink-0"
                          aria-label={t.fixedTab}
                        />
                      ) : (
                        <AlertCircle
                          className="w-3.5 h-3.5 text-orange shrink-0"
                          aria-label={t.bugHere}
                        />
                      ))}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleShowHint}
              aria-label={t.hint}
              title={t.hint}
              className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hintShown
                  ? 'text-ochre-soft bg-ochre-soft/10'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ochre-soft'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.hint}</span>
            </button>
          </div>

          {/* Single Calm Instruction Line */}
          <div dir={uiDir} className="shrink-0 px-4 py-3 border-b border-line-soft bg-canvas">
            <p
              className={`text-xs sm:text-sm leading-relaxed ${
                isFixed ? 'text-sage-soft' : 'text-ink'
              }`}
            >
              {isFixed ? (
                <>
                  <span className="font-semibold">{t.fixedPrefix}</span> {levelText.explanation}
                </>
              ) : (
                levelText.focusInstruction
              )}
            </p>
          </div>

          {/* Code Editor Body (strictly LTR) */}
          <div
            dir="ltr"
            className="flex-1 min-h-[200px] overflow-auto bg-editor font-mono text-xs sm:text-[13px] leading-6"
          >
            {!isViewingBugFile ? (
              <div className="min-h-full flex flex-col">
                <div
                  dir={uiDir}
                  className="px-4 py-2 bg-surface/70 border-b border-line-soft flex items-center justify-between gap-2 font-sans"
                >
                  <span className="text-xs text-ink-muted">{t.readOnlyView(activeFileName)}</span>
                  <button
                    type="button"
                    onClick={handleJumpToBug}
                    className="text-xs font-semibold text-ochre-soft hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.openFile(focusFileName)}
                  </button>
                </div>
                <div className="flex py-4">
                  <div
                    aria-hidden="true"
                    className="select-none shrink-0 pl-3 pr-3 text-right text-ink-subtle border-r border-line-soft tabular-nums"
                  >
                    {readOnlyOtherLines.map((_, idx) => (
                      <div key={idx}>{idx + 1}</div>
                    ))}
                  </div>
                  <pre className="flex-1 min-w-0 px-3 text-ink-muted whitespace-pre overflow-x-auto">
                    {readOnlyOtherLines.join('\n')}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="min-h-full flex flex-col">
                {editorView === 'full' && prefixLines.length > 0 && (
                  <div className="flex bg-canvas/70 opacity-60 select-text">
                    <div
                      aria-hidden="true"
                      className="select-none shrink-0 w-12 py-2 pl-2 pr-2.5 text-right text-ink-subtle border-r border-line-soft tabular-nums"
                    >
                      {prefixLines.map((_, idx) => (
                        <div key={idx}>{idx + 1}</div>
                      ))}
                    </div>
                    <pre className="flex-1 min-w-0 py-2 px-3 text-ink-subtle whitespace-pre overflow-x-auto">
                      {prefixLines.join('\n')}
                    </pre>
                  </div>
                )}

                <div
                  ref={focusSectionRef}
                  className={
                    editorView === 'full'
                      ? isFixed
                        ? 'border-y border-sage-soft/30 bg-sage-soft/[0.03]'
                        : 'border-y border-ochre-soft/30 bg-ochre-soft/[0.03]'
                      : ''
                  }
                >
                  <div className="flex">
                    <div
                      aria-hidden="true"
                      className="select-none shrink-0 w-12 py-4 text-right border-r border-line-soft tabular-nums"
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
                                  ? 'bg-sage-soft/12 text-sage-soft font-semibold'
                                  : 'bg-ochre-soft/12 text-ochre-soft font-semibold'
                                : 'text-ink-subtle'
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

                    <div className="relative flex-1 min-w-0">
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 py-4">
                        {editableLines.map((_, idx) => {
                          const isTarget = targetLineSet.has(idx);
                          return (
                            <div
                              key={idx}
                              className={`h-6 w-full ${
                                isTarget
                                  ? isFixed
                                    ? 'bg-sage-soft/8'
                                    : 'bg-ochre-soft/8'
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
                        className={`relative z-10 block w-full py-4 px-3.5 bg-transparent resize-none focus:outline-none whitespace-pre overflow-x-auto overflow-y-hidden leading-6 ${
                          currentLevel.focusFile === 'html' ? 'text-cyan-soft' : 'text-green-soft'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {editorView === 'full' && suffixLines.length > 0 && (
                  <div className="flex bg-canvas/70 opacity-60 select-text">
                    <div
                      aria-hidden="true"
                      className="select-none shrink-0 w-12 py-2 pl-2 pr-2.5 text-right text-ink-subtle border-r border-line-soft tabular-nums"
                    >
                      {suffixLines.map((_, idx) => (
                        <div key={idx}>{currentEndLine + idx + 1}</div>
                      ))}
                    </div>
                    <pre className="flex-1 min-w-0 py-2 px-3 text-ink-subtle whitespace-pre overflow-x-auto">
                      {suffixLines.join('\n')}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Minimal Action Footer */}
          <div
            dir={uiDir}
            className="shrink-0 p-4 border-t border-line-soft bg-canvas space-y-3"
          >
            {currentLevel.steps.length > 0 && (
              <ul className="space-y-1">
                {currentLevel.steps.map((step, idx) => {
                  const passed = stepResults[idx] ?? false;
                  const stepLabel = levelText.steps[step.id] ?? step.label;
                  return (
                    <li
                      key={step.id}
                      className={`flex items-center gap-2 text-xs ${
                        passed ? 'text-sage-soft' : 'text-ink-muted'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-sm border shrink-0 ${
                          passed
                            ? 'bg-green-hover border-green-hover text-white'
                            : 'border-line text-transparent'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span className={passed ? 'line-through opacity-75' : ''}>{stepLabel}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {attemptRemaining !== null && !isFixed && (
              <p role="alert" className="text-xs text-red-soft">
                {t.notFixedYet(attemptRemaining)}
              </p>
            )}

            {hintShown && !isFixed && (
              <p className="text-xs text-orange-soft leading-relaxed">
                <span className="font-semibold text-orange-soft">{t.hintPrefix}</span> {levelText.hint}
              </p>
            )}

            {isFixed ? (
              <button
                type="button"
                onClick={handleNextBug}
                className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap bg-green-hover hover:bg-green text-white cursor-pointer"
              >
                {levelIndex + 1 >= totalBugs ? t.seeScore : t.nextBug}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCheckFixAttempt}
                className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl text-sm font-semibold bg-accent hover:bg-accent-hover text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {t.checkFix}
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Pause Overlay */}
      {isPaused && (
        <div className="absolute inset-0 z-40 bg-white/75 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface border border-line shadow-lg rounded-2xl p-8 max-w-xs w-full text-center space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-3xl font-bold text-ink">{t.paused}</h2>
              <p className="text-xs text-ink-muted tabular-nums">
                {t.bugCounter(levelIndex + 1, totalBugs)} · {t.scoreLabel} {score}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-semibold text-white bg-accent rounded-xl hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current rtl:rotate-180" />
                {t.resume}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-medium text-ink bg-canvas border border-line rounded-xl hover:bg-surface-hover transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.restart}
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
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
