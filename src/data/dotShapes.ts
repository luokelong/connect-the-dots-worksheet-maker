export type ShapeId =
  | 'apple'
  | 'rocket'
  | 'whale'
  | 'butterfly'
  | 'sailboat'
  | 'dinosaur'
  | 'castle'
  | 'star';

export interface DotPoint {
  x: number;
  y: number;
  /** Outward X offset in local artboard units for the number label */
  labelDx: number;
  /** Outward Y offset in local artboard units for the number label */
  labelDy: number;
}

export type AnchorColorToken =
  | 'none'
  | 'paper'
  | 'ink'
  | 'muted'
  | 'leaf'
  | 'wood'
  | 'sky'
  | 'sun'
  | 'coral'
  | 'berry'
  | 'cheek';

export type VectorPrimitive =
  | {
      kind: 'path';
      d: string;
      fill?: AnchorColorToken;
      stroke?: AnchorColorToken;
      strokeWidth?: number;
      strokeDasharray?: string;
      strokeLinecap?: 'round' | 'butt' | 'square';
      strokeLinejoin?: 'round' | 'miter' | 'bevel';
    }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill?: AnchorColorToken;
      stroke?: AnchorColorToken;
      strokeWidth?: number;
    }
  | {
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill?: AnchorColorToken;
      stroke?: AnchorColorToken;
      strokeWidth?: number;
    }
  | {
      kind: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: AnchorColorToken;
      strokeWidth?: number;
      strokeDasharray?: string;
      strokeLinecap?: 'round' | 'butt';
    }
  | {
      kind: 'polygon';
      points: string;
      fill?: AnchorColorToken;
      stroke?: AnchorColorToken;
      strokeWidth?: number;
      strokeLinejoin?: 'round' | 'miter';
    };

export interface DotShapeDefinition {
  id: ShapeId;
  name: string;
  shortLabel: string;
  tracingWord: string;
  /** Local coordinate system dimensions */
  artWidth: number;
  artHeight: number;
  /** Whether connecting the final dot back to dot 1 closes the silhouette */
  closedPath: boolean;
  /** Full 20-dot perimeter sequence */
  dots: DotPoint[];
  /** Curated 10-dot indices into `dots` for Early Learner mode */
  easyIndices: number[];
  /** Optional subtle connector lines drawn from anchor art to first/last dots (like reference apple stem) */
  anchorConnectors?: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  /** Pre-drawn pure flat SVG anchor illustration rendered before dots */
  anchorArt: VectorPrimitive[];
  /** Compact 24x24 preview icon path for sidebar shape picker */
  pickerIconPath: string;
}

export const ART_WIDTH = 440;
export const ART_HEIGHT = 380;

/**
 * Helper to generate exact symmetrical 5-pointed star perimeter dots (20 points:
 * 5 outer tips, 5 inner valleys, and 10 edge midpoints) with outward label offsets.
 */
function buildStarDots(): DotPoint[] {
  const cx = 220;
  const cy = 196;
  const rOuter = 148;
  const rInner = 64;
  const vertices: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < 10; i++) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? rOuter : rInner;
    vertices.push({
      x: Math.round((cx + Math.cos(angle) * r) * 10) / 10,
      y: Math.round((cy + Math.sin(angle) * r) * 10) / 10,
    });
  }

  const allPoints: DotPoint[] = [];
  for (let i = 0; i < 10; i++) {
    const curr = vertices[i];
    const next = vertices[(i + 1) % 10];

    // Push vertex label radially outward from center
    const vx = curr.x - cx;
    const vy = curr.y - cy;
    const vLen = Math.hypot(vx, vy) || 1;
    const isOuter = i % 2 === 0;
    const dist = isOuter ? 21 : 20;
    allPoints.push({
      x: curr.x,
      y: curr.y,
      labelDx: Math.round((vx / vLen) * dist),
      labelDy: Math.round((vy / vLen) * dist),
    });

    // Edge midpoint with outward perpendicular normal (clockwise edge normal is (dy, -dx))
    const mx = Math.round(((curr.x + next.x) / 2) * 10) / 10;
    const my = Math.round(((curr.y + next.y) / 2) * 10) / 10;
    const ex = next.x - curr.x;
    const ey = next.y - curr.y;
    const eLen = Math.hypot(ex, ey) || 1;
    const nx = ey / eLen;
    const ny = -ex / eLen;
    allPoints.push({
      x: mx,
      y: my,
      labelDx: Math.round(nx * 19),
      labelDy: Math.round(ny * 19),
    });
  }

  return allPoints;
}

export const DOT_SHAPES: DotShapeDefinition[] = [
  {
    id: 'apple',
    name: 'Apple',
    shortLabel: 'Apple',
    tracingWord: 'APPLE',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Inspired directly by the classic apple connect-the-dots layout:
    // Dot 1 starts left of the stem and winds counter-clockwise around the fruit to Dot 20 on the right.
    dots: [
      { x: 184, y: 130, labelDx: -16, labelDy: -14 }, // 1 (left of stem)
      { x: 138, y: 118, labelDx: -12, labelDy: -19 }, // 2 (left top crest)
      { x: 92, y: 134, labelDx: -18, labelDy: -14 },  // 3
      { x: 64, y: 168, labelDx: -21, labelDy: -8 },   // 4
      { x: 56, y: 208, labelDx: -22, labelDy: 0 },    // 5
      { x: 64, y: 250, labelDx: -22, labelDy: 6 },    // 6
      { x: 86, y: 288, labelDx: -20, labelDy: 12 },   // 7
      { x: 116, y: 318, labelDx: -16, labelDy: 16 },  // 8
      { x: 152, y: 336, labelDx: -10, labelDy: 20 },  // 9
      { x: 188, y: 340, labelDx: -4, labelDy: 21 },   // 10
      { x: 220, y: 330, labelDx: 0, labelDy: 22 },    // 11 (bottom dimple)
      { x: 256, y: 340, labelDx: 6, labelDy: 21 },    // 12
      { x: 296, y: 332, labelDx: 12, labelDy: 20 },   // 13
      { x: 334, y: 308, labelDx: 18, labelDy: 14 },   // 14
      { x: 364, y: 274, labelDx: 21, labelDy: 10 },   // 15
      { x: 382, y: 232, labelDx: 22, labelDy: 4 },    // 16
      { x: 382, y: 188, labelDx: 22, labelDy: -4 },   // 17
      { x: 360, y: 146, labelDx: 20, labelDy: -10 },  // 18
      { x: 316, y: 120, labelDx: 14, labelDy: -18 },  // 19 (right top crest)
      { x: 258, y: 130, labelDx: 16, labelDy: -14 },  // 20 (right of stem)
    ],
    easyIndices: [0, 2, 4, 6, 8, 10, 12, 14, 16, 19],
    anchorConnectors: [
      { x1: 184, y1: 130, x2: 213, y2: 140 },
      { x1: 258, y1: 130, x2: 229, y2: 140 },
    ],
    anchorArt: [
      // Lush flat vector leaf branching upper-left from the stem
      {
        kind: 'path',
        d: 'M 224 100 C 224 58, 184 36, 134 40 C 134 86, 174 114, 224 100 Z',
        fill: 'leaf',
        stroke: 'ink',
        strokeWidth: 2.2,
        strokeLinejoin: 'round',
      },
      // Leaf central vein
      {
        kind: 'path',
        d: 'M 222 98 C 194 82, 166 64, 140 44',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
      },
      // Subtle side veins
      {
        kind: 'line',
        x1: 194,
        y1: 81,
        x2: 198,
        y2: 61,
        stroke: 'ink',
        strokeWidth: 1.2,
        strokeLinecap: 'round',
      },
      {
        kind: 'line',
        x1: 172,
        y1: 68,
        x2: 158,
        y2: 75,
        stroke: 'ink',
        strokeWidth: 1.2,
        strokeLinecap: 'round',
      },
      // Curved wooden stem
      {
        kind: 'path',
        d: 'M 213 152 C 213 118, 226 92, 249 74 C 254 70, 261 74, 258 80 C 240 97, 229 120, 229 152 Z',
        fill: 'wood',
        stroke: 'ink',
        strokeWidth: 2.2,
        strokeLinejoin: 'round',
      },
      // Apple crown dimple curve beneath stem
      {
        kind: 'path',
        d: 'M 184 142 C 204 156, 238 156, 258 142',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
      },
    ],
    pickerIconPath:
      'M12 7c-2.5-1.5-6-.5-6 3.5 0 4.5 3 8.5 6 8.5s6-4 6-8.5c0-4-3.5-5-6-3.5zm0 0c.3-2 1.5-3.5 3-4',
  },
  {
    id: 'rocket',
    name: 'Space Rocket',
    shortLabel: 'Rocket',
    tracingWord: 'ROCKET',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Starts at left base of thruster, traces around left fin, up left body, over nose tip,
    // down right body, around right fin to right base of thruster. Pre-drawn nozzle & flames bridge bottom.
    dots: [
      { x: 184, y: 294, labelDx: -14, labelDy: 18 },  // 1
      { x: 154, y: 310, labelDx: -18, labelDy: 14 },  // 2
      { x: 112, y: 320, labelDx: -20, labelDy: 10 },  // 3 (left fin tip)
      { x: 120, y: 274, labelDx: -22, labelDy: -2 },  // 4
      { x: 148, y: 238, labelDx: -22, labelDy: -8 },  // 5
      { x: 146, y: 192, labelDx: -22, labelDy: 0 },   // 6
      { x: 152, y: 146, labelDx: -22, labelDy: -4 },  // 7
      { x: 168, y: 104, labelDx: -20, labelDy: -10 }, // 8
      { x: 192, y: 68, labelDx: -18, labelDy: -14 },  // 9
      { x: 220, y: 40, labelDx: 0, labelDy: -20 },    // 10 (nose tip)
      { x: 248, y: 68, labelDx: 18, labelDy: -14 },   // 11
      { x: 272, y: 104, labelDx: 20, labelDy: -10 },  // 12
      { x: 288, y: 146, labelDx: 22, labelDy: -4 },   // 13
      { x: 294, y: 192, labelDx: 22, labelDy: 0 },    // 14
      { x: 292, y: 238, labelDx: 22, labelDy: -8 },   // 15
      { x: 320, y: 274, labelDx: 22, labelDy: -2 },   // 16
      { x: 328, y: 320, labelDx: 20, labelDy: 10 },   // 17 (right fin tip)
      { x: 286, y: 310, labelDx: 18, labelDy: 14 },   // 18
      { x: 256, y: 294, labelDx: 14, labelDy: 18 },   // 19
      { x: 220, y: 294, labelDx: 0, labelDy: -18 },   // 20 (center nozzle lip)
    ],
    easyIndices: [0, 2, 4, 6, 9, 12, 14, 16, 18, 19],
    anchorArt: [
      // Nose band stripe
      {
        kind: 'path',
        d: 'M 176 106 Q 220 116 264 106',
        fill: 'none',
        stroke: 'coral',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
      },
      // Porthole outer ring
      {
        kind: 'circle',
        cx: 220,
        cy: 174,
        r: 30,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 2.2,
      },
      // Porthole inner window
      {
        kind: 'circle',
        cx: 220,
        cy: 174,
        r: 20,
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      // Window reflection highlight
      {
        kind: 'path',
        d: 'M 210 166 C 213 161, 219 159, 224 160',
        fill: 'none',
        stroke: 'paper',
        strokeWidth: 2.4,
        strokeLinecap: 'round',
      },
      // Lower fuselage accent rivets
      {
        kind: 'circle',
        cx: 194,
        cy: 248,
        r: 3.2,
        fill: 'muted',
      },
      {
        kind: 'circle',
        cx: 220,
        cy: 252,
        r: 3.2,
        fill: 'muted',
      },
      {
        kind: 'circle',
        cx: 246,
        cy: 248,
        r: 3.2,
        fill: 'muted',
      },
      // Thruster exhaust flame below nozzle
      {
        kind: 'path',
        d: 'M 196 302 C 188 326, 200 348, 220 364 C 240 348, 252 326, 244 302 Z',
        fill: 'coral',
        stroke: 'ink',
        strokeWidth: 2,
        strokeLinejoin: 'round',
      },
      {
        kind: 'path',
        d: 'M 207 304 C 204 322, 210 334, 220 344 C 230 334, 236 322, 233 304 Z',
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.5,
        strokeLinejoin: 'round',
      },
      // Tiny background stars
      {
        kind: 'path',
        d: 'M 72 92 L 75 84 L 78 92 L 86 95 L 78 98 L 75 106 L 72 98 L 64 95 Z',
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.2,
      },
      {
        kind: 'path',
        d: 'M 366 132 L 368 126 L 370 132 L 376 134 L 370 136 L 368 142 L 366 136 L 360 134 Z',
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.2,
      },
    ],
    pickerIconPath:
      'M12 3c2.5 2 4 5.5 4 9.5L18 16l-3.5-.5L14 18h-4l-.5-2.5L6 16l2-3.5C8 8.5 9.5 5 12 3z',
  },
  {
    id: 'whale',
    name: 'Happy Whale',
    shortLabel: 'Whale',
    tracingWord: 'WHALE',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Starts left of blowhole, goes counter-clockwise around big forehead, belly, tail flukes, and back to blowhole
    dots: [
      { x: 158, y: 122, labelDx: -14, labelDy: -18 }, // 1 (left of blowhole)
      { x: 112, y: 132, labelDx: -16, labelDy: -16 }, // 2
      { x: 74, y: 162, labelDx: -20, labelDy: -10 },  // 3
      { x: 58, y: 204, labelDx: -22, labelDy: 0 },    // 4 (front nose)
      { x: 64, y: 248, labelDx: -22, labelDy: 10 },   // 5 (chin)
      { x: 96, y: 282, labelDx: -14, labelDy: 18 },   // 6
      { x: 142, y: 298, labelDx: -4, labelDy: 20 },   // 7 (belly)
      { x: 194, y: 298, labelDx: 2, labelDy: 20 },    // 8
      { x: 246, y: 284, labelDx: 10, labelDy: 18 },   // 9
      { x: 294, y: 256, labelDx: 14, labelDy: 18 },   // 10 (lower tail stem)
      { x: 334, y: 224, labelDx: 16, labelDy: 16 },   // 11
      { x: 378, y: 220, labelDx: 20, labelDy: 10 },   // 12 (lower fluke tip)
      { x: 386, y: 188, labelDx: 22, labelDy: 0 },    // 13
      { x: 356, y: 174, labelDx: 14, labelDy: -14 },  // 14 (fluke notch)
      { x: 372, y: 134, labelDx: 20, labelDy: -10 },  // 15 (upper fluke tip)
      { x: 334, y: 138, labelDx: 10, labelDy: -18 },  // 16
      { x: 306, y: 176, labelDx: 4, labelDy: -18 },   // 17 (upper tail stem)
      { x: 274, y: 168, labelDx: 10, labelDy: -18 },  // 18 (back)
      { x: 234, y: 138, labelDx: 12, labelDy: -18 },  // 19
      { x: 194, y: 122, labelDx: 14, labelDy: -18 },  // 20 (right of blowhole)
    ],
    easyIndices: [0, 2, 4, 6, 8, 11, 13, 14, 17, 19],
    anchorConnectors: [
      { x1: 158, y1: 122, x2: 194, y2: 122 },
    ],
    anchorArt: [
      // Water spout rising from blowhole
      {
        kind: 'path',
        d: 'M 176 118 C 176 82, 162 56, 136 52 C 122 50, 116 62, 126 70',
        fill: 'none',
        stroke: 'sky',
        strokeWidth: 3.5,
        strokeLinecap: 'round',
      },
      {
        kind: 'path',
        d: 'M 176 118 C 176 80, 190 54, 216 50 C 230 48, 236 60, 226 68',
        fill: 'none',
        stroke: 'sky',
        strokeWidth: 3.5,
        strokeLinecap: 'round',
      },
      // Water droplets
      {
        kind: 'circle',
        cx: 114,
        cy: 78,
        r: 4.5,
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.4,
      },
      {
        kind: 'circle',
        cx: 238,
        cy: 76,
        r: 4.5,
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.4,
      },
      {
        kind: 'circle',
        cx: 176,
        cy: 42,
        r: 4.5,
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.4,
      },
      // Friendly eye
      {
        kind: 'circle',
        cx: 120,
        cy: 210,
        r: 7.5,
        fill: 'ink',
      },
      {
        kind: 'circle',
        cx: 117.5,
        cy: 207.5,
        r: 2.4,
        fill: 'paper',
      },
      // Rosy cheek
      {
        kind: 'ellipse',
        cx: 136,
        cy: 224,
        rx: 9,
        ry: 5.5,
        fill: 'cheek',
      },
      // Happy smile
      {
        kind: 'path',
        d: 'M 74 238 C 94 252, 124 252, 146 240',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
      },
      // Cute side flipper inside belly
      {
        kind: 'path',
        d: 'M 164 252 C 176 268, 196 270, 204 256 C 194 246, 178 244, 164 252 Z',
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.8,
        strokeLinejoin: 'round',
      },
      // Ocean ripples below whale
      {
        kind: 'path',
        d: 'M 64 334 Q 94 324 124 334 T 184 334 T 244 334 T 304 334 T 364 334',
        fill: 'none',
        stroke: 'sky',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
      },
    ],
    pickerIconPath:
      'M4 14c0-4 3.5-7 8.5-7 3.5 0 6 2 7 4.5l2.5-2.5v5l-2.5-1.5C18 16 15 18 11 18c-4 0-7-1.5-7-4z',
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    shortLabel: 'Butterfly',
    tracingWord: 'BUTTERFLY',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Traces right upper wing, right lower wing, crosses under body to left lower wing and left upper wing.
    dots: [
      { x: 244, y: 128, labelDx: 10, labelDy: -18 },  // 1 (right upper shoulder)
      { x: 298, y: 82, labelDx: 10, labelDy: -19 },   // 2
      { x: 354, y: 92, labelDx: 18, labelDy: -14 },   // 3
      { x: 386, y: 136, labelDx: 22, labelDy: -4 },   // 4
      { x: 374, y: 186, labelDx: 22, labelDy: 6 },    // 5
      { x: 322, y: 214, labelDx: 20, labelDy: 10 },   // 6 (right wing waist)
      { x: 350, y: 256, labelDx: 20, labelDy: 10 },   // 7
      { x: 332, y: 304, labelDx: 18, labelDy: 14 },   // 8
      { x: 284, y: 318, labelDx: 8, labelDy: 20 },    // 9
      { x: 238, y: 282, labelDx: 12, labelDy: 18 },   // 10 (right lower anchor)
      { x: 202, y: 282, labelDx: -12, labelDy: 18 },  // 11 (left lower anchor)
      { x: 156, y: 318, labelDx: -8, labelDy: 20 },   // 12
      { x: 108, y: 304, labelDx: -18, labelDy: 14 },  // 13
      { x: 90, y: 256, labelDx: -20, labelDy: 10 },   // 14
      { x: 118, y: 214, labelDx: -20, labelDy: 10 },  // 15 (left wing waist)
      { x: 66, y: 186, labelDx: -22, labelDy: 6 },    // 16
      { x: 54, y: 136, labelDx: -22, labelDy: -4 },   // 17
      { x: 86, y: 92, labelDx: -18, labelDy: -14 },   // 18
      { x: 142, y: 82, labelDx: -10, labelDy: -19 },  // 19
      { x: 196, y: 128, labelDx: -10, labelDy: -18 }, // 20 (left upper shoulder)
    ],
    easyIndices: [0, 2, 4, 5, 7, 9, 10, 12, 14, 19],
    anchorConnectors: [
      { x1: 244, y1: 128, x2: 232, y2: 144 },
      { x1: 196, y1: 128, x2: 208, y2: 144 },
    ],
    anchorArt: [
      // Left & right curled antennae
      {
        kind: 'path',
        d: 'M 212 92 C 202 64, 184 54, 174 60',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
      },
      {
        kind: 'circle',
        cx: 172,
        cy: 61,
        r: 4.5,
        fill: 'berry',
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'path',
        d: 'M 228 92 C 238 64, 256 54, 266 60',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
      },
      {
        kind: 'circle',
        cx: 268,
        cy: 61,
        r: 4.5,
        fill: 'berry',
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      // Butterfly abdomen
      {
        kind: 'ellipse',
        cx: 220,
        cy: 210,
        rx: 15,
        ry: 78,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 2.2,
      },
      // Abdomen stripes
      {
        kind: 'line',
        x1: 206,
        y1: 184,
        x2: 234,
        y2: 184,
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'line',
        x1: 206,
        y1: 212,
        x2: 234,
        y2: 212,
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'line',
        x1: 208,
        y1: 240,
        x2: 232,
        y2: 240,
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      // Butterfly head
      {
        kind: 'circle',
        cx: 220,
        cy: 112,
        r: 20,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 2.2,
      },
      // Eyes and smile
      { kind: 'circle', cx: 213, cy: 109, r: 2.6, fill: 'ink' },
      { kind: 'circle', cx: 227, cy: 109, r: 2.6, fill: 'ink' },
      {
        kind: 'path',
        d: 'M 213 119 Q 220 125 227 119',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
      },
      // Decorative wing accent circles
      {
        kind: 'circle',
        cx: 318,
        cy: 146,
        r: 18,
        fill: 'berry',
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'circle',
        cx: 122,
        cy: 146,
        r: 18,
        fill: 'berry',
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'circle',
        cx: 292,
        cy: 266,
        r: 12,
        fill: 'coral',
        stroke: 'ink',
        strokeWidth: 1.5,
      },
      {
        kind: 'circle',
        cx: 148,
        cy: 266,
        r: 12,
        fill: 'coral',
        stroke: 'ink',
        strokeWidth: 1.5,
      },
    ],
    pickerIconPath:
      'M12 7v11M12 10c-3-4-8-3-8 1 0 2.5 2 3.5 4 3.5-2 1-3 3-1 4.5 2 1.5 5-.5 5-3m0-6c3-4 8-3 8 1 0 2.5-2 3.5-4 3.5 2 1 3 3 1 4.5-2 1.5-5-.5-5-3',
  },
  {
    id: 'sailboat',
    name: 'Sailboat',
    shortLabel: 'Sailboat',
    tracingWord: 'SAILBOAT',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Starts at left hull waterline, climbs front jib sail to mast top, sweeps down main sail,
    // around stern and right hull waterline. Pre-drawn ocean wave closes the waterline cleanly.
    dots: [
      { x: 108, y: 306, labelDx: -18, labelDy: 12 },  // 1 (left waterline)
      { x: 84, y: 266, labelDx: -22, labelDy: 4 },    // 2 (bow tip)
      { x: 112, y: 244, labelDx: -16, labelDy: -14 }, // 3 (front deck)
      { x: 88, y: 230, labelDx: -22, labelDy: -4 },   // 4 (jib corner)
      { x: 114, y: 190, labelDx: -20, labelDy: -10 }, // 5
      { x: 144, y: 150, labelDx: -20, labelDy: -10 }, // 6
      { x: 174, y: 110, labelDx: -20, labelDy: -10 }, // 7
      { x: 204, y: 74, labelDx: -18, labelDy: -14 },  // 8 (jib top)
      { x: 224, y: 54, labelDx: 14, labelDy: -18 },   // 9 (mast peak)
      { x: 256, y: 84, labelDx: 18, labelDy: -14 },   // 10
      { x: 288, y: 118, labelDx: 20, labelDy: -10 },  // 11
      { x: 318, y: 154, labelDx: 22, labelDy: -6 },   // 12
      { x: 344, y: 194, labelDx: 22, labelDy: -2 },   // 13
      { x: 364, y: 234, labelDx: 22, labelDy: 2 },    // 14 (main sail clew)
      { x: 320, y: 238, labelDx: 0, labelDy: -18 },   // 15
      { x: 358, y: 256, labelDx: 22, labelDy: 6 },    // 16 (stern deck)
      { x: 344, y: 292, labelDx: 20, labelDy: 10 },   // 17
      { x: 306, y: 310, labelDx: 12, labelDy: 18 },   // 18
      { x: 238, y: 312, labelDx: 0, labelDy: 20 },    // 19 (keel center)
      { x: 172, y: 312, labelDx: -6, labelDy: 20 },   // 20
    ],
    easyIndices: [0, 1, 3, 5, 8, 11, 13, 15, 17, 19],
    anchorConnectors: [
      { x1: 108, y1: 306, x2: 172, y2: 312 },
    ],
    anchorArt: [
      // Vertical wooden mast
      {
        kind: 'line',
        x1: 220,
        y1: 54,
        x2: 220,
        y2: 248,
        stroke: 'wood',
        strokeWidth: 4.5,
        strokeLinecap: 'round',
      },
      // Horizontal boom & deck beam
      {
        kind: 'line',
        x1: 116,
        y1: 248,
        x2: 350,
        y2: 248,
        stroke: 'ink',
        strokeWidth: 2,
        strokeLinecap: 'round',
      },
      // Waving triangular pennant flag at top of mast
      {
        kind: 'polygon',
        points: '220,52 178,60 220,70',
        fill: 'coral',
        stroke: 'ink',
        strokeWidth: 1.8,
        strokeLinejoin: 'round',
      },
      // Three cabin portholes
      {
        kind: 'circle',
        cx: 162,
        cy: 278,
        r: 10,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      {
        kind: 'circle',
        cx: 220,
        cy: 278,
        r: 10,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      {
        kind: 'circle',
        cx: 278,
        cy: 278,
        r: 10,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      // Cheerful corner sun
      {
        kind: 'circle',
        cx: 82,
        cy: 74,
        r: 20,
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      // Ocean waves below boat
      {
        kind: 'path',
        d: 'M 54 338 Q 84 326 114 338 T 174 338 T 234 338 T 294 338 T 354 338 T 396 338',
        fill: 'none',
        stroke: 'sky',
        strokeWidth: 2.5,
        strokeLinecap: 'round',
      },
    ],
    pickerIconPath:
      'M12 4v12M12 5l7 10H12M12 7L6 15h6M4 17h16l-2 3H6l-2-3z',
  },
  {
    id: 'dinosaur',
    name: 'Friendly Dinosaur',
    shortLabel: 'Dinosaur',
    tracingWord: 'DINOSAUR',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Starts at upper snout, winds clockwise over head, long neck, rounded back, sweeping tail,
    // hind leg, belly, front leg, and chest back up to smiling chin.
    dots: [
      { x: 74, y: 108, labelDx: -20, labelDy: -8 },   // 1 (snout tip)
      { x: 96, y: 74, labelDx: -14, labelDy: -18 },   // 2 (forehead)
      { x: 138, y: 70, labelDx: 10, labelDy: -19 },   // 3 (back of head)
      { x: 158, y: 108, labelDx: 20, labelDy: -8 },   // 4 (upper neck)
      { x: 168, y: 152, labelDx: 20, labelDy: -6 },   // 5 (mid neck)
      { x: 206, y: 164, labelDx: 6, labelDy: -20 },   // 6 (upper back)
      { x: 256, y: 166, labelDx: 8, labelDy: -20 },   // 7 (hip arch)
      { x: 300, y: 192, labelDx: 18, labelDy: -12 },  // 8 (upper tail)
      { x: 344, y: 224, labelDx: 18, labelDy: -12 },  // 9
      { x: 386, y: 248, labelDx: 20, labelDy: -4 },   // 10 (tail tip)
      { x: 348, y: 272, labelDx: 16, labelDy: 16 },   // 11 (under tail)
      { x: 300, y: 274, labelDx: 14, labelDy: 18 },   // 12
      { x: 294, y: 326, labelDx: 20, labelDy: 10 },   // 13 (back foot right)
      { x: 250, y: 326, labelDx: -6, labelDy: 20 },   // 14 (back foot left)
      { x: 244, y: 282, labelDx: 0, labelDy: 20 },    // 15 (belly)
      { x: 196, y: 282, labelDx: 0, labelDy: 20 },    // 16 (belly front)
      { x: 188, y: 326, labelDx: 14, labelDy: 18 },   // 17 (front foot right)
      { x: 144, y: 326, labelDx: -18, labelDy: 14 },  // 18 (front foot left)
      { x: 136, y: 252, labelDx: -22, labelDy: 4 },   // 19 (chest)
      { x: 118, y: 142, labelDx: -22, labelDy: 6 },   // 20 (throat -> meets pre-drawn smile)
    ],
    easyIndices: [0, 2, 4, 6, 9, 12, 14, 16, 18, 19],
    anchorConnectors: [
      { x1: 74, y1: 108, x2: 118, y2: 142 },
    ],
    anchorArt: [
      // Friendly eye
      { kind: 'circle', cx: 114, cy: 96, r: 6.5, fill: 'ink' },
      { kind: 'circle', cx: 112, cy: 94, r: 2.2, fill: 'paper' },
      // Rosy cheek
      { kind: 'ellipse', cx: 126, cy: 110, rx: 7.5, ry: 4.5, fill: 'cheek' },
      // Cute smile curve inside mouth
      {
        kind: 'path',
        d: 'M 86 118 Q 104 128 118 118',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 2,
        strokeLinecap: 'round',
      },
      // Playful dino spots on body
      {
        kind: 'circle',
        cx: 212,
        cy: 204,
        r: 13,
        fill: 'leaf',
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'circle',
        cx: 252,
        cy: 214,
        r: 16,
        fill: 'leaf',
        stroke: 'ink',
        strokeWidth: 1.6,
      },
      {
        kind: 'circle',
        cx: 230,
        cy: 244,
        r: 9,
        fill: 'leaf',
        stroke: 'ink',
        strokeWidth: 1.5,
      },
      // Little toenail arcs on feet
      {
        kind: 'path',
        d: 'M 150 326 Q 154 318 158 326 M 166 326 Q 170 318 174 326',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
      },
      {
        kind: 'path',
        d: 'M 256 326 Q 260 318 264 326 M 272 326 Q 276 318 280 326',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
      },
      // Grassy ground baseline
      {
        kind: 'line',
        x1: 86,
        y1: 334,
        x2: 344,
        y2: 334,
        stroke: 'leaf',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
      },
    ],
    pickerIconPath:
      'M6 9c0-2.5 2-4 4-4s3.5 1.5 3.5 4v3h3c2 0 4 2 4.5 5h-2.5v3h-3v-3h-4v3h-3v-5H6V9z',
  },
  {
    id: 'castle',
    name: 'Storybook Castle',
    shortLabel: 'Castle',
    tracingWord: 'CASTLE',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: false,
    // Starts at bottom-left base, traces up left tower, spire, battlements, center spire,
    // right battlements, right spire, and down to bottom-right base. Pre-drawn ground & gate close base.
    dots: [
      { x: 78, y: 326, labelDx: -20, labelDy: 6 },    // 1 (bottom-left base)
      { x: 78, y: 248, labelDx: -22, labelDy: 0 },    // 2
      { x: 78, y: 170, labelDx: -22, labelDy: 0 },    // 3
      { x: 64, y: 158, labelDx: -22, labelDy: -8 },   // 4 (left roof eave)
      { x: 104, y: 88, labelDx: -14, labelDy: -18 },  // 5 (left spire tip)
      { x: 144, y: 158, labelDx: 16, labelDy: -12 },  // 6 (left roof inner)
      { x: 134, y: 196, labelDx: -14, labelDy: 14 },  // 7
      { x: 166, y: 196, labelDx: 0, labelDy: 18 },    // 8 (left battlement)
      { x: 174, y: 146, labelDx: -20, labelDy: -4 },  // 9 (center tower left)
      { x: 220, y: 66, labelDx: 0, labelDy: -20 },    // 10 (center spire tip)
      { x: 266, y: 146, labelDx: 20, labelDy: -4 },   // 11 (center tower right)
      { x: 274, y: 196, labelDx: 0, labelDy: 18 },    // 12 (right battlement)
      { x: 306, y: 196, labelDx: 14, labelDy: 14 },   // 13
      { x: 296, y: 158, labelDx: -16, labelDy: -12 }, // 14 (right roof inner)
      { x: 336, y: 88, labelDx: 14, labelDy: -18 },   // 15 (right spire tip)
      { x: 376, y: 158, labelDx: 22, labelDy: -8 },   // 16 (right roof eave)
      { x: 362, y: 170, labelDx: 22, labelDy: 0 },    // 17
      { x: 362, y: 248, labelDx: 22, labelDy: 0 },    // 18
      { x: 362, y: 326, labelDx: 20, labelDy: 6 },    // 19 (bottom-right base)
      { x: 268, y: 326, labelDx: 0, labelDy: 20 },    // 20 (right of gate)
    ],
    easyIndices: [0, 3, 4, 6, 9, 12, 14, 15, 18, 19],
    anchorConnectors: [
      { x1: 78, y1: 326, x2: 172, y2: 326 },
    ],
    anchorArt: [
      // Spire flags
      {
        kind: 'line',
        x1: 220,
        y1: 66,
        x2: 220,
        y2: 38,
        stroke: 'ink',
        strokeWidth: 2,
      },
      {
        kind: 'polygon',
        points: '220,38 248,46 220,54',
        fill: 'coral',
        stroke: 'ink',
        strokeWidth: 1.6,
        strokeLinejoin: 'round',
      },
      {
        kind: 'line',
        x1: 104,
        y1: 88,
        x2: 104,
        y2: 64,
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      {
        kind: 'polygon',
        points: '104,64 126,70 104,76',
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.5,
      },
      {
        kind: 'line',
        x1: 336,
        y1: 88,
        x2: 336,
        y2: 64,
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      {
        kind: 'polygon',
        points: '336,64 358,70 336,76',
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.5,
      },
      // Arched wooden castle gate
      {
        kind: 'path',
        d: 'M 176 326 L 176 266 C 176 236, 264 236, 264 266 L 264 326 Z',
        fill: 'wood',
        stroke: 'ink',
        strokeWidth: 2.2,
        strokeLinejoin: 'round',
      },
      // Gate center seam & handles
      {
        kind: 'line',
        x1: 220,
        y1: 244,
        x2: 220,
        y2: 326,
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      { kind: 'circle', cx: 208, cy: 288, r: 3.5, fill: 'sun', stroke: 'ink', strokeWidth: 1.2 },
      { kind: 'circle', cx: 232, cy: 288, r: 3.5, fill: 'sun', stroke: 'ink', strokeWidth: 1.2 },
      // Arched windows on towers
      {
        kind: 'path',
        d: 'M 94 236 L 94 214 C 94 202, 114 202, 114 214 L 114 236 Z',
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      {
        kind: 'path',
        d: 'M 326 236 L 326 214 C 326 202, 346 202, 346 214 L 346 236 Z',
        fill: 'sky',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
      {
        kind: 'path',
        d: 'M 208 196 L 208 172 C 208 158, 232 158, 232 172 L 232 196 Z',
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.8,
      },
    ],
    pickerIconPath:
      'M3 20V11l2-3.5L7 11v2h3V8l2-3.5L14 8v5h3v-2l2-3.5L21 11v9H3z',
  },
  {
    id: 'star',
    name: 'Smiling Star',
    shortLabel: 'Star',
    tracingWord: 'STAR',
    artWidth: ART_WIDTH,
    artHeight: ART_HEIGHT,
    closedPath: true,
    dots: buildStarDots(),
    easyIndices: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18],
    anchorArt: [
      // Cute kawaii eyes centered inside star
      { kind: 'ellipse', cx: 196, cy: 192, rx: 7, ry: 9.5, fill: 'ink' },
      { kind: 'circle', cx: 193.5, cy: 188.5, r: 2.6, fill: 'paper' },
      { kind: 'ellipse', cx: 244, cy: 192, rx: 7, ry: 9.5, fill: 'ink' },
      { kind: 'circle', cx: 241.5, cy: 188.5, r: 2.6, fill: 'paper' },
      // Rosy cheeks
      { kind: 'ellipse', cx: 180, cy: 207, rx: 9, ry: 5.5, fill: 'cheek' },
      { kind: 'ellipse', cx: 260, cy: 207, rx: 9, ry: 5.5, fill: 'cheek' },
      // Happy wide smile
      {
        kind: 'path',
        d: 'M 203 211 C 211 224, 229 224, 237 211',
        fill: 'none',
        stroke: 'ink',
        strokeWidth: 2.6,
        strokeLinecap: 'round',
      },
      // Tiny exterior twinkle accents
      {
        kind: 'path',
        d: 'M 74 78 L 77 69 L 80 78 L 89 81 L 80 84 L 77 93 L 74 84 L 65 81 Z',
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.3,
      },
      {
        kind: 'path',
        d: 'M 366 84 L 368.5 77 L 371 84 L 378 86.5 L 371 89 L 368.5 96 L 366 89 L 359 86.5 Z',
        fill: 'sun',
        stroke: 'ink',
        strokeWidth: 1.3,
      },
    ],
    pickerIconPath:
      'M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5-4.7-4.6 6.5-.9L12 3z',
  },
];

export const SHAPE_BY_ID: Record<ShapeId, DotShapeDefinition> = DOT_SHAPES.reduce(
  (acc, shape) => {
    acc[shape.id] = shape;
    return acc;
  },
  {} as Record<ShapeId, DotShapeDefinition>
);

export const ALL_SHAPE_IDS: ShapeId[] = DOT_SHAPES.map((s) => s.id);
export const TOP_FOUR_SHAPE_IDS: ShapeId[] = ['apple', 'rocket', 'whale', 'butterfly'];

export type DotCountMode = 10 | 20;
export type StepMode = 1 | 2 | 5 | 10;

export function getActiveDots(shape: DotShapeDefinition, dotCount: DotCountMode): DotPoint[] {
  if (dotCount === 10) {
    return shape.easyIndices.map((idx) => shape.dots[idx]);
  }
  return shape.dots;
}

export function getNumberSequence(
  dotCount: DotCountMode,
  stepMode: StepMode,
  startNumber: number
): number[] {
  return Array.from({ length: dotCount }, (_, i) => startNumber + i * stepMode);
}

export function buildAutoInstruction(
  dotCount: DotCountMode,
  stepMode: StepMode,
  startNumber: number,
  closedPath: boolean
): string {
  const endNumber = startNumber + (dotCount - 1) * stepMode;
  const closeSuffix = closedPath ? ` (and back to ${startNumber})` : '';
  if (stepMode === 1) {
    return `Connect the dots from ${startNumber} to ${endNumber}${closeSuffix} to reveal the picture!`;
  }
  return `Count by ${stepMode}s from ${startNumber} to ${endNumber}${closeSuffix} to reveal the picture!`;
}
