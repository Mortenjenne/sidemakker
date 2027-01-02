// The fronts, backs, gables and ends of the small houses.
import { facade, type Kit } from "./facade";
import { EAVES, GABLE, RIDGE, WIDE } from "./measures";

/** The red lines of bricks that run along the whole row, and the dark foot of the wall. */
function bands({ bar }: Kit, wide: number) {
  bar(0, 0, wide, 0.55, "#6f6a62");
  for (const y of [0.95, 2.95, 3.15, 4.15, 5.95]) bar(0, y, wide, 0.09);
  // Teeth of brick under the roof.
  bar(0, 6.2, wide, 0.3, "#a98b58");
  for (let x = 0; x < wide; x += 0.3) bar(x, 6.2, 0.15, 0.18);
}

export const front = (door: string, lit: number) =>
  facade(
    (kit) => {
      const { bar, pane } = kit;
      bands(kit, WIDE);
      // A panelled door with a light above it, two steps up.
      bar(0.62, 0.2, 1.16, 2.62, "#94422c");
      bar(0.7, 0.3, 1, 2.44, "#ece8dd");
      bar(0.76, 0.3, 0.88, 1.95, door);
      for (const y of [0.45, 1.3])
        for (const x of [0.84, 1.24]) bar(x, y, 0.32, y > 1 ? 0.8 : 0.65, "#00000038");
      bar(0.76, 2.32, 0.88, 0.36, "#e7b565");
      bar(0.5, 0, 1.4, 0.3, "#a39d92");
      pane(3.1, 1.2, 1.05, 1.5, lit % 3);
      pane(4.85, 1.2, 1.05, 1.5, lit % 2 ? 2 : 0);
      pane(1.2, 4.3, 1, 1.4, (lit + 1) % 3);
      pane(3.05, 4.3, 1, 1.4, (lit + 2) % 3);
      pane(4.9, 4.3, 1, 1.4, lit % 2);
    },
    WIDE,
    EAVES,
  );

export const back = () =>
  facade(
    (kit) => {
      const { bar, pane } = kit;
      bar(0, 0, WIDE, 0.45, "#6f6a62");
      bar(0, 3.1, WIDE, 0.09);
      bar(4.5, 0.25, 0.95, 2.1, "#47604f");
      pane(1.2, 1.2, 1, 1.35, 2);
      pane(3.1, 1.2, 1, 1.35, 0);
      pane(1.4, 4.3, 1, 1.35, 0);
      pane(4.5, 4.3, 1, 1.35, 1);
    },
    WIDE,
    EAVES,
  );

export const gable = () =>
  facade(
    (kit) => {
      kit.bar(0, 0.1, GABLE.wide, 0.09);
      kit.bar(0, 1.75, GABLE.wide, 0.09);
      kit.pane(GABLE.wide / 2, 0.35, 1.15, 1.25, 2);
      kit.bar(GABLE.wide / 2 - 0.18, 2.3, 0.36, 0.36);
    },
    GABLE.wide,
    GABLE.point - EAVES,
  );

/** The wall at the end of a row, up to the ridge. */
export const end = () =>
  facade(
    ({ bar, pane }) => {
      bar(0, 0, WIDE, 0.55, "#6f6a62");
      for (const y of [0.95, 2.95, 3.15, 4.15, 5.95, 7.6]) bar(0, y, WIDE, 0.09);
      pane(2, 1.2, 0.8, 1.5, 2);
      pane(4.1, 4.3, 0.8, 1.4, 1);
      pane(WIDE / 2, 7, 0.75, 1.15, 2);
    },
    WIDE,
    RIDGE,
  );
