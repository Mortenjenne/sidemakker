// The parachute jump, as a film. It gets a plan and a place to draw, and can play, skip to the end and
// stop. It knows nothing about the server or the page, and only ever gets to know names.
import type * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { AreaMap } from "./city/map";
import { DETAIL, type Level } from "./detail";
import { filesAt } from "./files";
import type { At } from "./look/shapes";
import { picturesAreHere } from "./look/surface";
import { direct } from "./movement/camera";
import { ENDING } from "./movement/jump";
import { classInTheAir } from "./people/class-in-the-air";
import { playerOf, type Ended } from "./player";
import { buildRoom } from "./room/room";
import { openStage } from "./stage";
import { buildWorld } from "./surroundings/world";
import { wordsAt, type Words } from "./words";

/** The names in the order they land, two at each table. */
export type Plan = { names: readonly string[] };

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

/** Builds everything that can be seen, and tells how to draw it at any moment. */
function setUp({ model, map }: Files, { names }: Plan, choices: Required<Choices>) {
  const detail = DETAIL[choices.level];
  let shown: [t: number, view?: View] | null = null;
  const stage = openStage(choices.place, detail, () => shown && drawAt(...shown));
  const { scene, camera, renderer } = stage;
  const { dome, fill, time, mood } = buildWorld(scene, map, detail, renderer);
  const jumpers = classInTheAir(model, names, detail.round);
  scene.add(buildRoom(), ...jumpers.objects);

  function drawAt(t: number, view?: View) {
    shown = [t, view];
    time.value = t;
    jumpers.drawAt(t);
    mood(direct(camera, t, jumpers.jumps, jumpers.end));
    if (view) look(camera, view);
    dome.position.copy(camera.position);
    fill.position.copy(camera.position);
    camera.getWorldDirection(fill.target.position).add(camera.position);
    stage.draw();
    choices.onWords(wordsAt(t, jumpers.jumps, names));
  }
  return { stage, drawAt, length: jumpers.end + ENDING.over };
}

export type Film = ReturnType<typeof openFilm>;

export function openFilm(files: Files, plan: Plan, { level = "middle", ...choices }: Choices) {
  const { stage, length, ...film } = setUp(files, plan, { level, onWords: () => {}, ...choices });
  let isClosed = false;
  const drawAt: typeof film.drawAt = (t, view) => {
    if (!isClosed) film.drawAt(t, view);
  };
  const player = playerOf(drawAt, length);
  return {
    /** How many seconds it takes. */
    length,
    /** Draws a single moment, as the film shows it or from somewhere else. */
    drawAt,
    play: async (part?: Parameters<typeof player.play>[0]): Promise<Ended> =>
      isClosed ? "stopped" : player.play(part),
    skip: player.skip,
    /** Waits for the photographs, and draws a little of everything once. Then it plays smoothly. */
    getReady: async (part?: Parameters<typeof player.getReady>[0]): Promise<Ended> =>
      isClosed ? "stopped" : player.getReady(part, picturesAreHere()),
    /** How much was drawn in the last picture. */
    drawn: () => stage.renderer.info.render,
    /** Stops it for good, and gives the computer everything back. */
    stop() {
      if (isClosed) return;
      isClosed = true;
      player.stop();
      stage.close();
    },
  };
}
