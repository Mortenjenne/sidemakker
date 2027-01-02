// The parachute jump, as a film. It gets a plan and a place to draw, and can play, skip to the end and
// stop. It knows nothing about the server or the page, and only gets to know the room, the tables and a name
// for each seat.
import type * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Room } from "../../room/room";
import type { AreaMap } from "./city/map";
import { DETAIL, type Level } from "./detail";
import { filesAt } from "./files";
import type { At } from "./look/shapes";
import { picturesAreHere } from "./look/surface";
import { direct, type PlaceOnScreen } from "./movement/camera";
import { ENDING, jumpsOf } from "./movement/jump";
import { landingOrder } from "./movement/order";
import { sizeOf, type Plan } from "./movement/seats";
import { classInTheAir } from "./people/class-in-the-air";
import { playerOf, type Ended } from "./player";
import { buildRoom } from "./room/room";
import { openStage } from "./stage";
import { buildWorld } from "./surroundings/world";
import { wordsAt, type Words } from "./words";

export type { PlaceOnScreen, Plan };

type Files = { model: THREE.Object3D; map: AreaMap };

/** What the film must have before it can be opened. Fetch it once. */
export async function fetchFiles(): Promise<Files> {
  const [{ scene: model }, map] = await Promise.all([
    new GLTFLoader().loadAsync(`${filesAt}/jumper.glb`),
    fetch(`${filesAt}/area.json`).then((answer) => {
      if (!answer.ok) throw new Error(`The map wasn't there: ${answer.status}`);
      return answer.json() as Promise<AreaMap>;
    }),
  ]);
  return { model, map };
}

type Choices = {
  /** Where the film is drawn. It fills the whole element. */
  place: HTMLElement;
  level?: Level;
  /** Is told what to write next to every picture. */
  onWords?: (words: Words) => void;
  /** Where the page draws the plan afterwards, so that the last picture lies exactly under it. */
  drawing?: () => PlaceOnScreen | undefined;
  /** What the order of the landings is made of. */
  random?: () => number;
};

/** Looking from one place to another, in metres from the middle of the classroom. */
export type View = { from: At; to: At };

function look(camera: THREE.PerspectiveCamera, { from, to }: View) {
  camera.position.set(...from);
  camera.up.set(0, 1, 0);
  camera.fov = 55;
  camera.lookAt(...to);
  camera.updateProjectionMatrix();
}

/** The sky, the city and the school: most of the work, and the same whoever sits in the room. */
function setUp({ model, map }: Files, { room }: Plan, choices: Required<Choices>) {
  const detail = DETAIL[choices.level];
  let redraw: (() => void) | null = null;
  const stage = openStage(choices.place, detail, () => redraw?.());
  const { scene, camera, renderer } = stage;
  const { dome, fill, time, mood } = buildWorld(scene, map, detail, sizeOf(room), renderer);
  let shown: THREE.Object3D[] = [];

  /** Puts a class in the room instead of the one before. */
  function seat(plan: Plan) {
    const jumps = jumpsOf(plan, landingOrder(plan, choices.random));
    const jumpers = classInTheAir(model, jumps, detail.round);
    // Only hidden, because the graphics card forgets how to draw something when the last one is gone.
    for (const old of shown) old.visible = false;
    shown = [buildRoom(plan), ...jumpers.objects];
    scene.add(...shown);

    function drawAt(t: number, view?: View) {
      redraw = () => drawAt(t, view);
      time.value = t;
      jumpers.drawAt(t);
      mood(direct(camera, t, jumps, jumpers.end, plan.room, choices.drawing()));
      if (view) look(camera, view);
      dome.position.copy(camera.position);
      fill.position.copy(camera.position);
      camera.getWorldDirection(fill.target.position).add(camera.position);
      stage.draw();
      choices.onWords(wordsAt(t, jumps));
    }
    const length = jumpers.end + ENDING.over;
    return { drawAt, length, player: playerOf(drawAt, length) };
  }
  return { stage, seat };
}

/** A class without names, so that everything can be made ready before anyone knows who sits where. */
export function nobodyIn(room: Room): Plan {
  return {
    room,
    tables: Array.from({ length: 12 }, (_, i) => ({
      x: (room.width * ((i % 3) + 0.5)) / 3,
      y: (room.depth * (Math.floor(i / 3) + 0.5)) / 4,
      names: ["", ""] as const,
    })),
  };
}

export type Film = ReturnType<typeof openFilm>;

export function openFilm(files: Files, plan: Plan, { level = "middle", ...choices }: Choices) {
  const { stage, seat } = setUp(files, plan, {
    level,
    onWords: () => {},
    drawing: () => undefined,
    random: Math.random,
    ...choices,
  });
  let now = seat(plan);
  let isClosed = false;
  return {
    /** How many seconds it takes. */
    length: () => now.length,
    /** Draws a single moment, as the film shows it or from somewhere else. */
    drawAt(t: number, view?: View) {
      if (!isClosed) now.drawAt(t, view);
    },
    /** Another class in the same room. That is much quicker than to open a film for them. */
    seat(next: Plan) {
      if (isClosed) return;
      now.player.stop();
      now = seat(next);
    },
    play: async (part?: Parameters<typeof now.player.play>[0]): Promise<Ended> =>
      isClosed ? "stopped" : now.player.play(part),
    skip: () => now.player.skip(),
    /** Waits for the photographs, and draws a little of everything once. Then it plays smoothly. */
    getReady: async (part?: Parameters<typeof now.player.getReady>[0]): Promise<Ended> =>
      isClosed ? "stopped" : now.player.getReady(part, picturesAreHere().then(stage.warmUp)),
    /** How much was drawn in the last picture. */
    drawn: () => stage.renderer.info.render,
    /** Stops it for good, and gives the computer everything back. */
    stop() {
      if (isClosed) return;
      isClosed = true;
      now.player.stop();
      stage.close();
    },
  };
}
