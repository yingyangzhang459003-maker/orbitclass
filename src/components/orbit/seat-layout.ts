export const FIXED_COLS = 5;
export const FIXED_ROWS = 4;
export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const FIXED_SEAT_LABELS = [
  "A1", "A2", "A3", "A4", "A5",
  "B1", "B2", "B3", "B4", "B5",
  "C1", "C2", "C3", "C4", "C5",
  "D1", "D2", "D3", "D4", "D5",
] as const;

export type SeatSlotPosition = {
  index: number;
  seatLabel: string;
  row: number;
  col: number;
  x: number;
  y: number;
};

/**
 * 5 x 4 fixed seating geometry inside the 1920 x 1080 classroom stage:
 * - Left corridor (x: 0..380) holds bookshelf, water cooler / holiday tree, Recite Corner, lounge
 * - Top wall (y: 0..304) holds main blackboard + focus timer + teacher podium at (456, 318)
 * - Right dock (x: 1534..1904) holds Dictation Mini-Board & Star Leaderboard
 */
const FIELD = { x0: 404, x1: 1516, y0: 344, y1: 1002 };
const SEAT_W = 210;
const COL_GAP = 42;
const ROW_PITCH = 196;
const ABOVE = 114;
const BELOW = 74;

export const STAGE_SCALE = Math.min(
  0.94,
  (FIELD.x1 - FIELD.x0) / (FIXED_COLS * SEAT_W + (FIXED_COLS - 1) * COL_GAP),
  (FIELD.y1 - FIELD.y0) / ((FIXED_ROWS - 1) * ROW_PITCH + ABOVE + BELOW),
);

export const SEAT_POSITIONS: readonly SeatSlotPosition[] = (() => {
  const totalW = (FIXED_COLS * SEAT_W + (FIXED_COLS - 1) * COL_GAP) * STAGE_SCALE;
  const totalH = ((FIXED_ROWS - 1) * ROW_PITCH + ABOVE + BELOW) * STAGE_SCALE;
  const left = FIELD.x0 + (FIELD.x1 - FIELD.x0 - totalW) / 2;
  const top = FIELD.y0 + (FIELD.y1 - FIELD.y0 - totalH) / 2;

  const list: SeatSlotPosition[] = [];
  for (let row = 0; row < FIXED_ROWS; row += 1) {
    const y = top + ABOVE * STAGE_SCALE + row * ROW_PITCH * STAGE_SCALE;
    for (let col = 0; col < FIXED_COLS; col += 1) {
      const index = row * FIXED_COLS + col;
      const x =
        left +
        (SEAT_W * STAGE_SCALE) / 2 +
        col * (SEAT_W + COL_GAP) * STAGE_SCALE;
      list.push({
        index,
        seatLabel: FIXED_SEAT_LABELS[index],
        row,
        col,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
      });
    }
  }
  return list;
})();

export const SEAT_POSITION_MAP = new Map<string, SeatSlotPosition>(
  SEAT_POSITIONS.map((p) => [p.seatLabel, p]),
);

// Away zone standing coordinates in the left corridor (recite corner) and near podium (ask teacher)
export const RECITE_SPOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 145, y: 690 },
  { x: 255, y: 745 },
  { x: 155, y: 820 },
  { x: 265, y: 865 },
];

export const ASK_TEACHER_SPOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 356, y: 378 },
  { x: 318, y: 422 },
  { x: 368, y: 454 },
];
