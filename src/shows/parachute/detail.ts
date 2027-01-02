/** How much there is to draw. A computer that is too slow for one level can use the one below. */
export type Level = "low" | "middle" | "high";

export type Detail = {
  /** How many of the screen's own points are drawn. */
  ratio: number;
  /** Lamps, windows and the sun glow a little, as they do in a camera. */
  glow: boolean;
  /** Smooth edges, for the level without glow. */
  smooth: boolean;
  /** How large the picture of the shadows is. 0 is none. */
  shadows: number;
  /** How far out there are houses, and how far out they have all their details. */
  reach: number;
  dormers: number;
  clouds: number;
  trees: number;
  /** How round helmets are. */
  round: number;
};

export const DETAIL: Record<Level, Detail> = {
  low: {
    smooth: false,
    ratio: 0.75,
    glow: false,
    shadows: 0,
    reach: 520,
    dormers: 160,
    clouds: 8,
    trees: 300,
    round: 4,
  },
  middle: {
    smooth: true,
    ratio: 1,
    glow: true,
    shadows: 2048,
    reach: 800,
    dormers: 330,
    clouds: 14,
    trees: 900,
    round: 6,
  },
  high: {
    smooth: true,
    ratio: 1.5,
    glow: true,
    shadows: 4096,
    reach: 820,
    dormers: 700,
    clouds: 20,
    trees: 1700,
    round: 8,
  },
};
