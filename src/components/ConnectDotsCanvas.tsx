import React from 'react';
import type { HostTier, PaperConfig, ThemeId, ThemeOption } from '../types/print';
import {
  ART_HEIGHT,
  ART_WIDTH,
  buildAutoInstruction,
  getActiveDots,
  getNumberSequence,
  type AnchorColorToken,
  type DotCountMode,
  type DotPoint,
  type DotShapeDefinition,
  type StepMode,
  type VectorPrimitive,
} from '../data/dotShapes';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white line art ready to color',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#737373]'],
  },
  {
    id: 'playful-rainbow',
    name: 'Playful Rainbow',
    description: 'Warm cream sheet with colorful numbered dots',
    isPro: true,
    swatchClasses: ['bg-[#FDF8EE]', 'bg-[#E11D48]', 'bg-[#0284C7]'],
  },
  {
    id: 'classroom-pastel',
    name: 'Classroom Pastel',
    description: 'Clean white paper with sky blue & mint accents',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#0284C7]', 'bg-[#0F766E]'],
  },
  {
    id: 'classic-storybook',
    name: 'Classic Storybook',
    description: 'Warm ivory sheet with forest & serif styling',
    isPro: true,
    swatchClasses: ['bg-[#FAF7F0]', 'bg-[#1E4D3B]', 'bg-[#B4533C]'],
  },
];

interface SheetThemePalette {
  pageFill: string;
  frameStroke: string;
  frameWidth: number;
  frameRadius: number;
  accentRuleStroke: string;
  headingFill: string;
  instructionFill: string;
  mutedTextFill: string;
  nameLineStroke: string;
  dotFillCycle: string[];
  labelFillCycle: string[];
  startRingStroke: string;
  startHintStroke: string;
  answerLineStroke: string;
  tracingGuideStroke: string;
  tracingMidlineStroke: string;
  tracingTextFill: string;
  titleFont: string;
  bodyFont: string;
  numberFont: string;
  metaFont: string;
  anchorColors: Record<AnchorColorToken, string>;
}

const THEME_PALETTES: Record<ThemeId, SheetThemePalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    frameStroke: '#222222',
    frameWidth: 0.9,
    frameRadius: 0,
    accentRuleStroke: '#D4D4D4',
    headingFill: '#111111',
    instructionFill: '#333333',
    mutedTextFill: '#666666',
    nameLineStroke: '#737373',
    dotFillCycle: ['#111111'],
    labelFillCycle: ['#111111'],
    startRingStroke: '#111111',
    startHintStroke: '#666666',
    answerLineStroke: '#111111',
    tracingGuideStroke: '#B3B3B3',
    tracingMidlineStroke: '#CCCCCC',
    tracingTextFill: '#C7C7C7',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    numberFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    anchorColors: {
      none: 'none',
      paper: '#FFFFFF',
      ink: '#1A1A1A',
      muted: '#555555',
      leaf: '#FFFFFF',
      wood: '#FFFFFF',
      sky: '#FFFFFF',
      sun: '#FFFFFF',
      coral: '#FFFFFF',
      berry: '#FFFFFF',
      cheek: '#E5E5E5',
    },
  },
  'playful-rainbow': {
    pageFill: '#FDF8EE',
    frameStroke: '#E6D6BC',
    frameWidth: 1.25,
    frameRadius: 10,
    accentRuleStroke: '#E8C58E',
    headingFill: '#2B2118',
    instructionFill: '#544334',
    mutedTextFill: '#85705D',
    nameLineStroke: '#B8A28A',
    dotFillCycle: [
      '#E11D48',
      '#EA580C',
      '#0284C7',
      '#65A30D',
      '#D97706',
      '#2563EB',
      '#9333EA',
      '#059669',
    ],
    labelFillCycle: [
      '#E11D48',
      '#EA580C',
      '#0284C7',
      '#4D7C0F',
      '#B45309',
      '#1D4ED8',
      '#7E22CE',
      '#047857',
    ],
    startRingStroke: '#E11D48',
    startHintStroke: '#EA580C',
    answerLineStroke: '#D9534F',
    tracingGuideStroke: '#CBB89D',
    tracingMidlineStroke: '#DFD2BD',
    tracingTextFill: '#D4C4AC',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    numberFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    anchorColors: {
      none: 'none',
      paper: '#FDF8EE',
      ink: '#3E2A1E',
      muted: '#85705D',
      leaf: '#2E9E4B',
      wood: '#E3C79E',
      sky: '#38BDF8',
      sun: '#FBBF24',
      coral: '#F97316',
      berry: '#C084FC',
      cheek: '#FDA4AF',
    },
  },
  'classroom-pastel': {
    pageFill: '#FFFFFF',
    frameStroke: '#93C5FD',
    frameWidth: 1.25,
    frameRadius: 8,
    accentRuleStroke: '#BAE6FD',
    headingFill: '#0F2942',
    instructionFill: '#335370',
    mutedTextFill: '#64748B',
    nameLineStroke: '#94A3B8',
    dotFillCycle: ['#0284C7', '#0F766E'],
    labelFillCycle: ['#0F2942', '#115E59'],
    startRingStroke: '#0284C7',
    startHintStroke: '#0284C7',
    answerLineStroke: '#0284C7',
    tracingGuideStroke: '#94A3B8',
    tracingMidlineStroke: '#CBD5E1',
    tracingTextFill: '#CBD5E1',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    numberFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    anchorColors: {
      none: 'none',
      paper: '#FFFFFF',
      ink: '#1E3A5F',
      muted: '#64748B',
      leaf: '#86EFAC',
      wood: '#FDE68A',
      sky: '#BAE6FD',
      sun: '#FEF08A',
      coral: '#FDBA74',
      berry: '#DDD6FE',
      cheek: '#FECDD3',
    },
  },
  'classic-storybook': {
    pageFill: '#FAF7F0',
    frameStroke: '#1E4D3B',
    frameWidth: 1.2,
    frameRadius: 0,
    accentRuleStroke: '#C8B99E',
    headingFill: '#1E4D3B',
    instructionFill: '#4A5D53',
    mutedTextFill: '#6F7C74',
    nameLineStroke: '#A39A88',
    dotFillCycle: ['#1E4D3B', '#B4533C'],
    labelFillCycle: ['#1E4D3B', '#9A3F2B'],
    startRingStroke: '#B4533C',
    startHintStroke: '#B4533C',
    answerLineStroke: '#1E4D3B',
    tracingGuideStroke: '#BDB29F',
    tracingMidlineStroke: '#D6CEBE',
    tracingTextFill: '#CFC7B6',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
    numberFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Times", Georgia, serif',
    anchorColors: {
      none: 'none',
      paper: '#FAF7F0',
      ink: '#1E3A2F',
      muted: '#6F7C74',
      leaf: '#5F8D6B',
      wood: '#D7BEA0',
      sky: '#88AFC2',
      sun: '#E3B963',
      coral: '#C96F53',
      berry: '#9D7B9B',
      cheek: '#E6A89C',
    },
  },
};

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function renderPrimitive(
  prim: VectorPrimitive,
  palette: SheetThemePalette,
  key: string,
  inkSaverLineOnly: boolean
) {
  const resolveColor = (token?: AnchorColorToken) => {
    if (!token || token === 'none') {
      return 'none';
    }
    if (inkSaverLineOnly && prim.kind !== 'circle' && token !== 'ink' && token !== 'paper') {
      // Keep strokes visible in Ink Saver while leaving fills white for coloring
      return palette.anchorColors[token];
    }
    return palette.anchorColors[token];
  };

  const resolveStroke = (token?: AnchorColorToken) => {
    if (!token || token === 'none') {
      return 'none';
    }
    if (inkSaverLineOnly && token !== 'paper') {
      return '#222222';
    }
    return palette.anchorColors[token];
  };

  switch (prim.kind) {
    case 'path':
      return (
        <path
          key={key}
          d={prim.d}
          fill={resolveColor(prim.fill)}
          stroke={resolveStroke(prim.stroke)}
          strokeWidth={prim.strokeWidth}
          strokeDasharray={prim.strokeDasharray}
          strokeLinecap={prim.strokeLinecap}
          strokeLinejoin={prim.strokeLinejoin}
        />
      );
    case 'circle':
      return (
        <circle
          key={key}
          cx={prim.cx}
          cy={prim.cy}
          r={prim.r}
          fill={resolveColor(prim.fill)}
          stroke={resolveStroke(prim.stroke)}
          strokeWidth={prim.strokeWidth}
        />
      );
    case 'ellipse':
      return (
        <ellipse
          key={key}
          cx={prim.cx}
          cy={prim.cy}
          rx={prim.rx}
          ry={prim.ry}
          fill={resolveColor(prim.fill)}
          stroke={resolveStroke(prim.stroke)}
          strokeWidth={prim.strokeWidth}
        />
      );
    case 'line':
      return (
        <line
          key={key}
          x1={prim.x1}
          y1={prim.y1}
          x2={prim.x2}
          y2={prim.y2}
          stroke={resolveStroke(prim.stroke)}
          strokeWidth={prim.strokeWidth ?? 1.6}
          strokeDasharray={prim.strokeDasharray}
          strokeLinecap={prim.strokeLinecap}
        />
      );
    case 'polygon':
      return (
        <polygon
          key={key}
          points={prim.points}
          fill={resolveColor(prim.fill)}
          stroke={resolveStroke(prim.stroke)}
          strokeWidth={prim.strokeWidth}
          strokeLinejoin={prim.strokeLinejoin}
        />
      );
  }
}

function buildPolylinePoints(dots: DotPoint[], closedPath: boolean): string {
  const coords = dots.map((d) => `${d.x},${d.y}`);
  if (closedPath && dots.length > 1) {
    coords.push(`${dots[0].x},${dots[0].y}`);
  }
  return coords.join(' ');
}

function renderStartHintArrow(
  from: DotPoint,
  to: DotPoint,
  stroke: string
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 14) {
    return null;
  }
  const ux = dx / dist;
  const uy = dy / dist;
  const startX = from.x + ux * 10;
  const startY = from.y + uy * 10;
  const endX = to.x - ux * 11;
  const endY = to.y - uy * 11;

  // Arrowhead wings
  const arrowLen = 7;
  const arrowWidth = 4.2;
  const baseX = endX - ux * arrowLen;
  const baseY = endY - uy * arrowLen;
  const leftX = baseX - uy * arrowWidth;
  const leftY = baseY + ux * arrowWidth;
  const rightX = baseX + uy * arrowWidth;
  const rightY = baseY - ux * arrowWidth;

  return (
    <g>
      <line
        x1={startX}
        y1={startY}
        x2={baseX}
        y2={baseY}
        stroke={stroke}
        strokeWidth={1.7}
        strokeDasharray="4 3.5"
        strokeLinecap="round"
      />
      <polygon
        points={`${endX},${endY} ${leftX},${leftY} ${rightX},${rightY}`}
        fill={stroke}
      />
    </g>
  );
}

export function computeAnswerKeyPageCount(
  shapeCount: number,
  includeAnswerKey: boolean
): number {
  if (!includeAnswerKey || shapeCount <= 0) {
    return 0;
  }
  return Math.ceil(shapeCount / 4);
}

export function computeTotalPageCount(
  shapeCount: number,
  includeAnswerKey: boolean
): number {
  return shapeCount + computeAnswerKeyPageCount(shapeCount, includeAnswerKey);
}

export interface ConnectDotsCanvasProps {
  shapes: DotShapeDefinition[];
  dotCount: DotCountMode;
  stepMode: StepMode;
  startNumber: number;
  customTitle: string;
  customInstruction: string;
  showNameDate: boolean;
  showStartHint: boolean;
  showWordTracing: boolean;
  includeAnswerKey: boolean;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function ConnectDotsCanvas({
  shapes,
  dotCount,
  stepMode,
  startNumber,
  customTitle,
  customInstruction,
  showNameDate,
  showStartHint,
  showWordTracing,
  includeAnswerKey,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: ConnectDotsCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;
  const isInkSaver = themeId === 'ink-saver';

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const padX = 24;
  const contentX = innerX + padX;
  const contentW = innerW - padX * 2;
  const centerX = widthPt / 2;
  const footerY = innerY + innerH - 16;

  const numbers = getNumberSequence(dotCount, stepMode, startNumber);
  const endNumber = numbers[numbers.length - 1];
  const rangeSummary =
    stepMode === 1
      ? `${startNumber}–${endNumber}`
      : `By ${stepMode}s (${startNumber}–${endNumber})`;

  const answerKeyPages: DotShapeDefinition[][] = [];
  if (includeAnswerKey) {
    for (let i = 0; i < shapes.length; i += 4) {
      answerKeyPages.push(shapes.slice(i, i + 4));
    }
  }

  const totalPages = shapes.length + answerKeyPages.length;
  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  const renderPageFrame = () => (
    <>
      <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />
      <rect
        x={innerX}
        y={innerY}
        width={innerW}
        height={innerH}
        rx={palette.frameRadius}
        ry={palette.frameRadius}
        fill="none"
        stroke={palette.frameStroke}
        strokeWidth={palette.frameWidth}
      />
    </>
  );

  const renderFooter = (leftLabel: string, pageNumber: number) => (
    <g>
      <text
        x={contentX}
        y={footerY}
        fill={palette.mutedTextFill}
        fontFamily={palette.metaFont}
        fontSize={8}
        dominantBaseline="alphabetic"
      >
        {leftLabel}
      </text>

      {showFreeWatermark ? (
        <text
          x={centerX}
          y={footerY}
          fill="#999999"
          fontFamily={palette.bodyFont}
          fontSize={8}
          fontWeight={400}
          letterSpacing={0.4}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          PrintReadyTool.com
        </text>
      ) : null}

      <text
        x={contentX + contentW}
        y={footerY}
        fill={palette.headingFill}
        fontFamily={palette.metaFont}
        fontSize={8}
        fontWeight={700}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {`Page ${pageNumber} of ${totalPages}`}
      </text>
    </g>
  );

  const renderPuzzleArt = (
    shape: DotShapeDefinition,
    isAnswerMode: boolean,
    labelScale: number
  ) => {
    const activeDots = getActiveDots(shape, dotCount);
    const labelFontSize =
      dotCount === 10
        ? Math.round(16 * labelScale)
        : Math.round(14.5 * labelScale);
    const dotRadius = isAnswerMode ? 3.2 : dotCount === 10 ? 5.2 : 4.6;

    return (
      <g>
        {/* Subtle pre-drawn connectors from anchor art (e.g., Apple stem ticks) */}
        {shape.anchorConnectors?.map((conn, idx) => (
          <line
            key={`conn-${idx}`}
            x1={conn.x1}
            y1={conn.y1}
            x2={conn.x2}
            y2={conn.y2}
            stroke={palette.anchorColors.ink}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        ))}

        {/* Pre-drawn flat vector anchor artwork */}
        {shape.anchorArt.map((prim, idx) =>
          renderPrimitive(prim, palette, `art-${idx}`, isInkSaver)
        )}

        {/* Answer Key completed connecting silhouette */}
        {isAnswerMode ? (
          <polyline
            points={buildPolylinePoints(activeDots, shape.closedPath)}
            fill="none"
            stroke={palette.answerLineStroke}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {/* Optional Start Hint arrow from Dot 1 -> Dot 2 */}
        {!isAnswerMode && showStartHint && activeDots.length >= 2
          ? renderStartHintArrow(activeDots[0], activeDots[1], palette.startHintStroke)
          : null}

        {/* Numbered Perimeter Dots */}
        {activeDots.map((dot, idx) => {
          const num = numbers[idx];
          const dotColor =
            palette.dotFillCycle[idx % palette.dotFillCycle.length];
          const labelColor =
            palette.labelFillCycle[idx % palette.labelFillCycle.length];
          const isStartDot = idx === 0 && !isAnswerMode && showStartHint;
          // Push 3-digit numbers slightly further outward to keep extra breathing room
          const digitBoost = num >= 100 ? 1.18 : num >= 10 ? 1.05 : 1;
          const labelX = dot.x + dot.labelDx * digitBoost;
          const labelY = dot.y + dot.labelDy * digitBoost;

          return (
            <g key={`dot-${idx}`}>
              {isStartDot ? (
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r={dotRadius + 4.2}
                  fill="none"
                  stroke={palette.startRingStroke}
                  strokeWidth={1.4}
                  strokeDasharray="2.5 2"
                />
              ) : null}

              <circle
                cx={dot.x}
                cy={dot.y}
                r={dotRadius}
                fill={dotColor}
              />

              {!isAnswerMode ? (
                <text
                  x={labelX}
                  y={labelY}
                  fill={labelColor}
                  fontFamily={palette.numberFont}
                  fontSize={labelFontSize}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {num}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <>
      {/* 1. Worksheet Pages (1 per selected shape) */}
      {shapes.map((shape, pageIndex) => {
        const pageNumber = pageIndex + 1;
        const resolvedTitle = clampText(
          customTitle.trim()
            ? shapes.length > 1
              ? `${customTitle.trim()} — ${shape.name}`
              : customTitle.trim()
            : `Connect the Dots: ${shape.name}`,
          48
        );
        const resolvedInstruction = clampText(
          customInstruction.trim() ||
            buildAutoInstruction(dotCount, stepMode, startNumber, shape.closedPath),
          82
        );

        // Compute vertical zones cleanly inside the safe area
        const nameRowY = innerY + 28;
        const titleY = showNameDate ? innerY + 66 : innerY + 46;
        const instructionY = titleY + 21;
        const headerBottomY = instructionY + 14;

        const tracingBlockHeight = showWordTracing ? 64 : 0;
        const artTopY = headerBottomY + 12;
        const artBottomY = footerY - 18 - tracingBlockHeight;
        const availW = contentW;
        const availH = Math.max(240, artBottomY - artTopY);

        const scale = Math.min(availW / ART_WIDTH, availH / ART_HEIGHT);
        const scaledW = ART_WIDTH * scale;
        const scaledH = ART_HEIGHT * scale;
        const offsetX = contentX + (availW - scaledW) / 2;
        const offsetY = artTopY + (availH - scaledH) / 2;

        // Word tracing guide coordinates
        const traceTopY = footerY - 62;
        const traceMidY = traceTopY + 17;
        const traceBaseY = traceTopY + 34;
        const spacedTracingWord = shape.tracingWord.split('').join(' ');

        return (
          <div
            key={`sheet-${paper.id}-${shape.id}-${pageIndex}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`${resolvedTitle} worksheet - Page ${pageNumber} of ${totalPages}`}
            >
              {renderPageFrame()}

              {/* Optional Name & Date Classroom Header */}
              {showNameDate ? (
                <g>
                  <text
                    x={contentX}
                    y={nameRowY}
                    fill={palette.mutedTextFill}
                    fontFamily={palette.bodyFont}
                    fontSize={10}
                    fontWeight={600}
                    dominantBaseline="alphabetic"
                  >
                    Name:
                  </text>
                  <line
                    x1={contentX + 38}
                    y1={nameRowY + 1}
                    x2={contentX + contentW * 0.62}
                    y2={nameRowY + 1}
                    stroke={palette.nameLineStroke}
                    strokeWidth={0.85}
                  />
                  <text
                    x={contentX + contentW * 0.68}
                    y={nameRowY}
                    fill={palette.mutedTextFill}
                    fontFamily={palette.bodyFont}
                    fontSize={10}
                    fontWeight={600}
                    dominantBaseline="alphabetic"
                  >
                    Date:
                  </text>
                  <line
                    x1={contentX + contentW * 0.68 + 32}
                    y1={nameRowY + 1}
                    x2={contentX + contentW}
                    y2={nameRowY + 1}
                    stroke={palette.nameLineStroke}
                    strokeWidth={0.85}
                  />
                </g>
              ) : null}

              {/* Sheet Title & Instruction */}
              <text
                x={centerX}
                y={titleY}
                fill={palette.headingFill}
                fontFamily={palette.titleFont}
                fontSize={21}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {resolvedTitle}
              </text>

              <text
                x={centerX}
                y={instructionY}
                fill={palette.instructionFill}
                fontFamily={palette.bodyFont}
                fontSize={11.5}
                fontWeight={400}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {resolvedInstruction}
              </text>

              {/* Subtle Single Hairline Rule below header */}
              <line
                x1={contentX + 32}
                y1={headerBottomY}
                x2={contentX + contentW - 32}
                y2={headerBottomY}
                stroke={palette.accentRuleStroke}
                strokeWidth={0.75}
              />

              {/* Centered Connect-the-Dots Vector Artboard */}
              <g transform={`translate(${offsetX.toFixed(2)}, ${offsetY.toFixed(2)}) scale(${scale.toFixed(4)})`}>
                {renderPuzzleArt(shape, false, 1)}
              </g>

              {/* Optional Word Tracing Practice Footer */}
              {showWordTracing ? (
                <g>
                  <text
                    x={contentX}
                    y={traceTopY - 6}
                    fill={palette.mutedTextFill}
                    fontFamily={palette.bodyFont}
                    fontSize={8.5}
                    fontWeight={600}
                    dominantBaseline="alphabetic"
                  >
                    Trace the word &amp; color the picture:
                  </text>
                  <line
                    x1={contentX}
                    y1={traceTopY}
                    x2={contentX + contentW}
                    y2={traceTopY}
                    stroke={palette.tracingGuideStroke}
                    strokeWidth={0.8}
                  />
                  <line
                    x1={contentX}
                    y1={traceMidY}
                    x2={contentX + contentW}
                    y2={traceMidY}
                    stroke={palette.tracingMidlineStroke}
                    strokeWidth={0.8}
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={contentX}
                    y1={traceBaseY}
                    x2={contentX + contentW}
                    y2={traceBaseY}
                    stroke={palette.tracingGuideStroke}
                    strokeWidth={0.9}
                  />
                  <text
                    x={centerX}
                    y={traceBaseY - 3}
                    fill={palette.tracingTextFill}
                    fontFamily={palette.numberFont}
                    fontSize={30}
                    fontWeight={700}
                    letterSpacing={5}
                    textAnchor="middle"
                    dominantBaseline="alphabetic"
                  >
                    {spacedTracingWord}
                  </text>
                </g>
              ) : null}

              {renderFooter(`${shape.name} · ${rangeSummary}`, pageNumber)}
            </svg>
          </div>
        );
      })}

      {/* 2. Optional Answer Key Pages */}
      {answerKeyPages.map((batch, batchIndex) => {
        const pageIndex = shapes.length + batchIndex;
        const pageNumber = pageIndex + 1;
        const isSingleAnswer = shapes.length === 1;
        const keyHeaderY = innerY + 46;
        const keySubY = keyHeaderY + 19;
        const keyRuleY = keySubY + 14;
        const gridTopY = keyRuleY + 16;
        const gridBottomY = footerY - 22;
        const gridH = gridBottomY - gridTopY;

        return (
          <div
            key={`answer-key-${paper.id}-${batchIndex}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`Answer Key - Page ${pageNumber} of ${totalPages}`}
            >
              {renderPageFrame()}

              <text
                x={centerX}
                y={keyHeaderY}
                fill={palette.headingFill}
                fontFamily={palette.titleFont}
                fontSize={20}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {answerKeyPages.length > 1
                  ? `Answer Key (${batchIndex + 1} of ${answerKeyPages.length})`
                  : 'Answer Key'}
              </text>

              <text
                x={centerX}
                y={keySubY}
                fill={palette.instructionFill}
                fontFamily={palette.bodyFont}
                fontSize={11}
                fontWeight={400}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {`Completed picture reference · ${dotCount} dots · ${rangeSummary}`}
              </text>

              <line
                x1={contentX + 32}
                y1={keyRuleY}
                x2={contentX + contentW - 32}
                y2={keyRuleY}
                stroke={palette.accentRuleStroke}
                strokeWidth={0.75}
              />

              {isSingleAnswer ? (
                (() => {
                  const shape = batch[0];
                  const availH = gridH - 36;
                  const scale = Math.min(contentW / ART_WIDTH, availH / ART_HEIGHT);
                  const scaledW = ART_WIDTH * scale;
                  const scaledH = ART_HEIGHT * scale;
                  const ox = contentX + (contentW - scaledW) / 2;
                  const oy = gridTopY + (availH - scaledH) / 2;

                  return (
                    <g>
                      <g transform={`translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${scale.toFixed(4)})`}>
                        {renderPuzzleArt(shape, true, 1)}
                      </g>
                      <text
                        x={centerX}
                        y={gridBottomY - 6}
                        fill={palette.headingFill}
                        fontFamily={palette.titleFont}
                        fontSize={16}
                        fontWeight={700}
                        textAnchor="middle"
                        dominantBaseline="alphabetic"
                      >
                        {shape.name}
                      </text>
                    </g>
                  );
                })()
              ) : (
                (() => {
                  const cols = 2;
                  const rows = batch.length <= 2 ? 1 : 2;
                  const gapX = 20;
                  const gapY = 20;
                  const cellW = (contentW - gapX) / cols;
                  const cellH = rows === 1 ? Math.min(gridH * 0.72, 360) : (gridH - gapY) / rows;
                  const startY =
                    rows === 1 ? gridTopY + (gridH - cellH) / 2 : gridTopY;

                  return batch.map((shape, idx) => {
                    const col = idx % cols;
                    const row = Math.floor(idx / cols);
                    const cellX = contentX + col * (cellW + gapX);
                    const cellY = startY + row * (cellH + gapY);
                    const artPad = 14;
                    const labelH = 26;
                    const boxArtW = cellW - artPad * 2;
                    const boxArtH = cellH - artPad * 2 - labelH;
                    const scale = Math.min(boxArtW / ART_WIDTH, boxArtH / ART_HEIGHT);
                    const scaledW = ART_WIDTH * scale;
                    const scaledH = ART_HEIGHT * scale;
                    const ox = cellX + artPad + (boxArtW - scaledW) / 2;
                    const oy = cellY + artPad + (boxArtH - scaledH) / 2;

                    return (
                      <g key={`key-cell-${shape.id}`}>
                        <rect
                          x={cellX}
                          y={cellY}
                          width={cellW}
                          height={cellH}
                          rx={6}
                          ry={6}
                          fill="none"
                          stroke={palette.accentRuleStroke}
                          strokeWidth={0.85}
                        />
                        <g transform={`translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${scale.toFixed(4)})`}>
                          {renderPuzzleArt(shape, true, 1)}
                        </g>
                        <text
                          x={cellX + cellW / 2}
                          y={cellY + cellH - 10}
                          fill={palette.headingFill}
                          fontFamily={palette.titleFont}
                          fontSize={12}
                          fontWeight={700}
                          textAnchor="middle"
                          dominantBaseline="alphabetic"
                        >
                          {`${batchIndex * 4 + idx + 1}. ${shape.name}`}
                        </text>
                      </g>
                    );
                  });
                })()
              )}

              {renderFooter(`Answer Key · ${rangeSummary}`, pageNumber)}
            </svg>
          </div>
        );
      })}
    </>
  );
}
