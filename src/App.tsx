import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import {
  ConnectDotsCanvas,
  THEME_OPTIONS,
  computeAnswerKeyPageCount,
  computeTotalPageCount,
} from './components/ConnectDotsCanvas';
import {
  ALL_SHAPE_IDS,
  DOT_SHAPES,
  SHAPE_BY_ID,
  TOP_FOUR_SHAPE_IDS,
  buildAutoInstruction,
  type DotCountMode,
  type ShapeId,
  type StepMode,
} from './data/dotShapes';
import type { HostContext, HostTier, PaperSize, ThemeId, ToastNotice } from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

type SheetMode = 'single' | 'pack';

interface WorksheetFormState extends Record<string, unknown> {
  mode: SheetMode;
  selectedShapeId: ShapeId;
  packShapeIds: ShapeId[];
  dotCount: DotCountMode;
  stepMode: StepMode;
  startNumber: number;
  customTitle: string;
  customInstruction: string;
  showNameDate: boolean;
  showStartHint: boolean;
  showWordTracing: boolean;
  includeAnswerKey: boolean;
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'connect-the-dots-worksheet-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

const DEFAULT_FORM_STATE: WorksheetFormState = {
  mode: 'single',
  selectedShapeId: 'apple',
  packShapeIds: [...TOP_FOUR_SHAPE_IDS],
  dotCount: 20,
  stepMode: 1,
  startNumber: 1,
  customTitle: '',
  customInstruction: '',
  showNameDate: true,
  showStartHint: true,
  showWordTracing: true,
  includeAnswerKey: false,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const VALID_SHAPE_IDS = new Set<ShapeId>(ALL_SHAPE_IDS);
const VALID_STEP_MODES = new Set<StepMode>([1, 2, 5, 10]);

function clampStartNumber(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(500, Math.round(value)));
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: WorksheetFormState
): WorksheetFormState {
  const mode: SheetMode =
    raw.mode === 'single' || raw.mode === 'pack' ? raw.mode : defaults.mode;

  const selectedShapeId: ShapeId =
    typeof raw.selectedShapeId === 'string' &&
    VALID_SHAPE_IDS.has(raw.selectedShapeId as ShapeId)
      ? (raw.selectedShapeId as ShapeId)
      : defaults.selectedShapeId;

  let packShapeIds = defaults.packShapeIds;
  if (Array.isArray(raw.packShapeIds)) {
    const filtered = Array.from(
      new Set(
        raw.packShapeIds.filter(
          (item): item is ShapeId =>
            typeof item === 'string' && VALID_SHAPE_IDS.has(item as ShapeId)
        )
      )
    );
    if (filtered.length > 0) {
      packShapeIds = filtered;
    }
  }

  const dotCount: DotCountMode =
    raw.dotCount === 10 || raw.dotCount === 20 ? raw.dotCount : defaults.dotCount;

  const stepMode: StepMode =
    typeof raw.stepMode === 'number' && VALID_STEP_MODES.has(raw.stepMode as StepMode)
      ? (raw.stepMode as StepMode)
      : defaults.stepMode;

  const startNumber = clampStartNumber(raw.startNumber, defaults.startNumber);

  const customTitle =
    typeof raw.customTitle === 'string'
      ? raw.customTitle.slice(0, 64)
      : defaults.customTitle;

  const customInstruction =
    typeof raw.customInstruction === 'string'
      ? raw.customInstruction.slice(0, 96)
      : defaults.customInstruction;

  const showNameDate =
    typeof raw.showNameDate === 'boolean' ? raw.showNameDate : defaults.showNameDate;
  const showStartHint =
    typeof raw.showStartHint === 'boolean' ? raw.showStartHint : defaults.showStartHint;
  const showWordTracing =
    typeof raw.showWordTracing === 'boolean'
      ? raw.showWordTracing
      : defaults.showWordTracing;
  const includeAnswerKey =
    typeof raw.includeAnswerKey === 'boolean'
      ? raw.includeAnswerKey
      : defaults.includeAnswerKey;

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;

  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    mode,
    selectedShapeId,
    packShapeIds,
    dotCount,
    stepMode,
    startNumber,
    customTitle,
    customInstruction,
    showNameDate,
    showStartHint,
    showWordTracing,
    includeAnswerKey,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 52);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );

  const {
    mode,
    selectedShapeId,
    packShapeIds,
    dotCount,
    stepMode,
    startNumber,
    customTitle,
    customInstruction,
    showNameDate,
    showStartHint,
    showWordTracing,
    includeAnswerKey,
    paperSize,
    themeId,
  } = formState;

  const [startInputText, setStartInputText] = useState<string>(String(startNumber));

  // Keep numeric input string synced when startNumber changes via step mode or Reset
  useEffect(() => {
    setStartInputText(String(startNumber));
  }, [startNumber]);

  const updateFormField = useCallback(
    <K extends keyof WorksheetFormState>(field: K, value: WorksheetFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const activeShapes = useMemo(() => {
    if (mode === 'single') {
      return [SHAPE_BY_ID[selectedShapeId] ?? DOT_SHAPES[0]];
    }
    const ordered = DOT_SHAPES.filter((s) => packShapeIds.includes(s.id));
    return ordered.length > 0 ? ordered : [DOT_SHAPES[0]];
  }, [mode, selectedShapeId, packShapeIds]);

  const answerKeyPages = computeAnswerKeyPageCount(
    activeShapes.length,
    includeAnswerKey
  );
  const pageCount = computeTotalPageCount(activeShapes.length, includeAnswerKey);
  const endNumber = startNumber + (dotCount - 1) * stepMode;

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  // Keep ref array trimmed cleanly when pageCount changes
  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored default Apple 1–20 worksheet, US Letter paper, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleTogglePackShape = useCallback(
    (shapeId: ShapeId) => {
      setFormState((prev) => {
        const exists = prev.packShapeIds.includes(shapeId);
        if (exists) {
          if (prev.packShapeIds.length <= 1) {
            return prev;
          }
          return {
            ...prev,
            packShapeIds: prev.packShapeIds.filter((id) => id !== shapeId),
          };
        }
        return {
          ...prev,
          packShapeIds: [...prev.packShapeIds, shapeId],
        };
      });
    },
    [setFormState]
  );

  const handleStepModeChange = useCallback(
    (nextStep: StepMode) => {
      setFormState((prev) => {
        const isDefaultStepStart =
          prev.startNumber === 1 ||
          prev.startNumber === 2 ||
          prev.startNumber === 5 ||
          prev.startNumber === 10;
        const nextStart = isDefaultStepStart ? nextStep : prev.startNumber;
        return {
          ...prev,
          stepMode: nextStep,
          startNumber: nextStart,
        };
      });
    },
    [setFormState]
  );

  const handleStartInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '').slice(0, 3);
    setStartInputText(cleaned);
    if (cleaned.length > 0) {
      const parsed = clampStartNumber(Number(cleaned), startNumber);
      updateFormField('startNumber', parsed);
    }
  };

  const handleStartInputBlur = () => {
    if (startInputText.trim() === '') {
      setStartInputText(String(startNumber));
      return;
    }
    const clamped = clampStartNumber(Number(startInputText), startNumber);
    updateFormField('startNumber', clamped);
    setStartInputText(String(clamped));
  };

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const fallbackTitle = customTitle.trim()
      ? customTitle.trim()
      : mode === 'single'
        ? `connect-the-dots-${activeShapes[0].id}-${startNumber}-to-${endNumber}`
        : `connect-the-dots-pack-${activeShapes.length}-shapes`;
    const filename = toSafeFilename(fallbackTitle);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    // Wait two frames so the loading spinner and disabled button paint before serialization
    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const autoTitlePlaceholder =
    mode === 'single'
      ? `Connect the Dots: ${activeShapes[0].name}`
      : 'Connect the Dots Activity Pack';

  const autoInstructionPlaceholder = buildAutoInstruction(
    dotCount,
    stepMode,
    startNumber,
    activeShapes[0].closedPath
  );

  const controls = (
    <>
      {/* 1. Picture & Pack */}
      <section aria-labelledby="section-picture" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-picture" className="text-xs font-semibold text-slate-900">
            1. Picture &amp; Pack
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        {/* Single Sheet vs Multi-Shape Pack Switcher */}
        <div
          role="group"
          aria-label="Worksheet output mode"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
        >
          {(
            [
              { id: 'single', label: 'Single Sheet' },
              { id: 'pack', label: 'Multi-Shape Pack' },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => updateFormField('mode', item.id)}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  active
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Pack quick selection bar */}
        {mode === 'pack' ? (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 font-tabular">
              {activeShapes.length} of {DOT_SHAPES.length} shapes · {pageCount}{' '}
              {pageCount === 1 ? 'page' : 'pages'}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateFormField('packShapeIds', [...TOP_FOUR_SHAPE_IDS])}
                className="font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-0.5"
              >
                Top 4
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => updateFormField('packShapeIds', [...ALL_SHAPE_IDS])}
                className="font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-0.5"
              >
                All 8
              </button>
            </div>
          </div>
        ) : null}

        {/* 8-Shape Visual Selector Grid */}
        <div
          role={mode === 'single' ? 'radiogroup' : 'group'}
          aria-label="Connect-the-dots picture library"
          className="grid grid-cols-4 gap-2"
        >
          {DOT_SHAPES.map((shape) => {
            const isSelected =
              mode === 'single'
                ? selectedShapeId === shape.id
                : packShapeIds.includes(shape.id);

            return (
              <button
                key={shape.id}
                type="button"
                role={mode === 'single' ? 'radio' : 'checkbox'}
                aria-checked={isSelected}
                onClick={() => {
                  if (mode === 'single') {
                    updateFormField('selectedShapeId', shape.id);
                  } else {
                    handleTogglePackShape(shape.id);
                  }
                }}
                className={`relative min-h-[68px] px-1.5 py-2 rounded-xl border text-center transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                {mode === 'pack' && isSelected ? (
                  <span
                    className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-white text-slate-900 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : null}

                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={shape.pickerIconPath} />
                </svg>
                <span className="text-[11px] font-medium leading-none truncate max-w-full">
                  {shape.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Number Sequence */}
      <section aria-labelledby="section-sequence" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-sequence" className="text-xs font-semibold text-slate-900">
            2. Number Sequence
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
            {stepMode === 1
              ? `${startNumber}–${endNumber}`
              : `By ${stepMode}s · ${startNumber}–${endNumber}`}
          </span>
        </div>

        {/* Dot Count / Difficulty */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">Dot Count</span>
          <div
            role="group"
            aria-label="Dot count difficulty"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {(
              [
                { value: 10, label: '10 Dots (Easy)' },
                { value: 20, label: '20 Dots (Standard)' },
              ] as const
            ).map((opt) => {
              const active = dotCount === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFormField('dotCount', opt.value)}
                  className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Count By Step Mode */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">Count By</span>
          <div
            role="group"
            aria-label="Skip counting step"
            className="grid grid-cols-4 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {(
              [
                { value: 1, label: '1s (+1)' },
                { value: 2, label: '2s (+2)' },
                { value: 5, label: '5s (+5)' },
                { value: 10, label: '10s (+10)' },
              ] as const
            ).map((opt) => {
              const active = stepMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleStepModeChange(opt.value)}
                  className={`min-h-[34px] px-1.5 py-1.5 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Starting Number */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="start-number" className="text-xs font-medium text-slate-700">
              Starting Number
            </label>
            <span className="text-[11px] text-slate-500 font-tabular">
              Ends at {endNumber}
            </span>
          </div>
          <input
            id="start-number"
            type="text"
            inputMode="numeric"
            value={startInputText}
            onChange={(e) => handleStartInputChange(e.target.value)}
            onBlur={handleStartInputBlur}
            placeholder="1"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Sheet Details */}
      <section aria-labelledby="section-details" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-details" className="text-xs font-semibold text-slate-900">
            3. Sheet Details
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Optional overrides
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="custom-title" className="text-xs font-medium text-slate-700">
              Worksheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {customTitle.length}/64
            </span>
          </div>
          <input
            id="custom-title"
            type="text"
            value={customTitle}
            maxLength={64}
            onChange={(e) => updateFormField('customTitle', e.target.value)}
            placeholder={autoTitlePlaceholder}
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="custom-instruction" className="text-xs font-medium text-slate-700">
              Instruction Line
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {customInstruction.length}/96
            </span>
          </div>
          <input
            id="custom-instruction"
            type="text"
            value={customInstruction}
            maxLength={96}
            onChange={(e) => updateFormField('customInstruction', e.target.value)}
            placeholder={autoInstructionPlaceholder}
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        {/* Classroom & Helper Toggles */}
        <div className="space-y-2 pt-0.5">
          {(
            [
              {
                field: 'showNameDate',
                label: 'Name & Date header line',
                meta: null,
                checked: showNameDate,
              },
              {
                field: 'showStartHint',
                label: 'Start hint arrow (first → second dot)',
                meta: null,
                checked: showStartHint,
              },
              {
                field: 'showWordTracing',
                label: 'Word tracing footer',
                meta: null,
                checked: showWordTracing,
              },
              {
                field: 'includeAnswerKey',
                label: 'Include Answer Key',
                meta: includeAnswerKey
                  ? `+${answerKeyPages} ${answerKeyPages === 1 ? 'page' : 'pages'}`
                  : null,
                checked: includeAnswerKey,
              },
            ] as const
          ).map((toggle) => (
            <label
              key={toggle.field}
              className="flex items-center justify-between gap-3 min-h-[38px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 transition-colors cursor-pointer select-none"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <input
                  type="checkbox"
                  checked={toggle.checked}
                  onChange={(e) => updateFormField(toggle.field, e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-slate-900 cursor-pointer shrink-0"
                />
                <span className="text-xs font-medium text-slate-700 truncate">
                  {toggle.label}
                </span>
              </span>
              {toggle.meta ? (
                <span className="text-[11px] font-medium text-slate-500 font-tabular whitespace-nowrap shrink-0">
                  {toggle.meta}
                </span>
              ) : null}
            </label>
          ))}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24–32 lb (90–120 gsm) uncoated paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; in your PDF viewer so dot spacing, tracing baselines,
          and 36 pt safe margins stay crisp and proportional.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Crayon &amp; Marker Ready
          </strong>
          Use matte 24–32 lb paper for coloring after connecting the dots, or pick the Ink Saver
          theme for zero-fill black line art.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Reusable Practice Centers
          </strong>
          Slip printed sheets into clear dry-erase pockets so early learners can practice
          sequential and skip counting over and over.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Connect-the-Dots Worksheet Maker"
      toolSubtitle="Customize pictures, number steps, hints & print themes"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <ConnectDotsCanvas
          shapes={activeShapes}
          dotCount={dotCount}
          stepMode={stepMode}
          startNumber={startNumber}
          customTitle={customTitle}
          customInstruction={customInstruction}
          showNameDate={showNameDate}
          showStartHint={showStartHint}
          showWordTracing={showWordTracing}
          includeAnswerKey={includeAnswerKey}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
