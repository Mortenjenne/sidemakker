import * as THREE from "three";
import { loadArea } from "./area.js";
import { direct } from "./camera.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { Crowd, loadJumper } from "./jumper.js";
import { picturesAreHere } from "./look.js";
import { Parachutes } from "./gear.js";
import { buildPlane } from "./plane.js";
import { Jump, TIMES, canopyOver, ease, planeAt } from "./jump.js";
import { FrameTimer } from "./frame-timer.js";
import { NAMES } from "./names.js";
import { buildRoom } from "./room.js";
import { buildWorld } from "./world.js";

/** `reach` is how far out there are houses, and `dormers` how far out they have all their details. */
const DETAIL = {
  lav: {
    ratio: 0.75,
    glow: false,
    shadows: 0,
    reach: 520,
    dormers: 160,
    clouds: 8,
    trees: 300,
    round: 4,
  },
  mellem: {
    ratio: 1,
    glow: true,
    shadows: 2048,
    reach: 800,
    dormers: 330,
    clouds: 14,
    trees: 900,
    round: 6,
  },
  høj: {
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
/** The part with most to draw: everyone in the air over the city, and the first ones landing. */
const MEASURE = { from: 15, to: 35 };

const find = (id) => document.getElementById(id);
const settings = new URLSearchParams(location.search);
let show = null;

function coloursFor(count) {
  // Yellow first, and then around the circle in steps that keep neighbours far apart.
  return Array.from({ length: count }, (_, i) =>
    new THREE.Color().setHSL((0.135 + i * 0.381966) % 1, 0.86, i % 2 ? 0.5 : 0.53),
  );
}

function nameTag(name) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const draw = canvas.getContext("2d");
  draw.font = "600 74px system-ui, sans-serif";
  const width = Math.min(500, draw.measureText(name).width + 52);
  draw.fillStyle = "rgb(16 17 20 / 82%)";
  draw.beginPath();
  draw.roundRect(256 - width / 2, 6, width, 100, 30);
  draw.fill();
  draw.fillStyle = "#fff";
  draw.textAlign = "center";
  draw.textBaseline = "middle";
  draw.fillText(name, 256, 60, 460);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      transparent: true,
      fog: false,
      toneMapped: false,
    }),
  );
  tag.scale.set(1.75, 0.383, 1);
  tag.renderOrder = 10;
  return tag;
}

function glowing(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.55, 1));
  composer.addPass(new OutputPass());
  return composer;
}

function build(count, level) {
  const detail = DETAIL[level];
  const canvas = document.createElement("canvas");
  find("stage").replaceChildren(canvas);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: level !== "lav",
    powerPreference: "high-performance",
  });
  renderer.info.autoReset = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = detail.shadows > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 6000);
  const { dome, fill, time, mood } = buildWorld(scene, detail, renderer);
  const plane = buildPlane();
  const colours = coloursFor(count);
  const crowd = new Crowd(colours, detail.round);
  const parachutes = new Parachutes(colours);
  const tags = NAMES.slice(0, count).map(nameTag);
  scene.add(buildRoom(), plane.group, crowd.group, parachutes.group, ...tags);

  const jumps = colours.map((_, i) => new Jump(i));
  const end = Math.max(...jumps.map(({ land }) => land));

  // Lamps, windows and the sun glow a little, as they do in a camera.
  const composer = detail.glow ? glowing(renderer, scene, camera) : null;

  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * detail.ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
  };
  resize();
  addEventListener("resize", resize);

  function drawAt(t) {
    time.value = t;
    plane.group.position.copy(planeAt(t));
    plane.group.visible = t < 26;
    plane.set(ease(t, ...TIMES.door), ease(t, ...TIMES.lamp), t);
    const away = new THREE.Vector3(0, -9999, 0);
    jumps.forEach((jump, i) => {
      const now = jump.at(t, end + 0.4);
      const { position } = now;
      crowd.place(i, position, now.turn, now.body);
      parachutes.place(
        i,
        now.canopy > 0 ? canopyOver(now, now.canopy) : away,
        now.canopyTurn ?? now.turn,
        now.canopy,
      );
      // Seen close by, the big name at the bottom is enough until the end.
      const shown =
        count > 2 ? ease(t, jump.land + 0.1, jump.land + 0.5) : ease(t, end + 6.2, end + 7);
      // Not while the camera looks at the board from behind.
      const isBehind = t > end + 1.7 && t < end + 5.6;
      tags[i].visible = shown > 0 && !isBehind;
      tags[i].material.opacity = shown;
      tags[i].position
        .copy(jump.seat)
        .add(
          new THREE.Vector3(
            i % 2 ? 0.12 : -0.12,
            1.32 + (i % 2) * 0.36 * (1 - ease(t, end + 6.2, end + 9.2)),
            -ease(t, end + 6.2, end + 9.2) * (i % 2 ? 0.28 : 0.72),
          ),
        );
    });
    crowd.done();
    parachutes.done();
    const inside = direct(camera, t, jumps, end);
    mood(inside);
    if (settings.has("from")) lookAround(camera);
    dome.position.copy(camera.position);
    fill.position.copy(camera.position);
    camera.getWorldDirection(fill.target.position).add(camera.position);
    renderer.info.reset();
    if (composer) composer.render();
    else renderer.render(scene, camera);
    tell(t, jumps);
  }

  function dispose() {
    removeEventListener("resize", resize);
    scene.traverse(({ geometry, material }) => {
      geometry?.dispose();
      for (const one of [material].flat()) {
        one?.map?.dispose();
        one?.dispose?.();
      }
    });
    scene.environment.dispose();
    composer?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { renderer, drawAt, dispose, length: end + 14 };
}

/** The words on top of the picture: how many are still in the air, and who has just landed. */
function tell(t, jumps) {
  const inAir = jumps.filter((jump) => t >= jump.exit && t < jump.land).length;
  find("in-air").textContent = inAir > 0 && jumps.length > 1 ? `${inAir} i luften` : "";
  const landed = jumps.findLast((jump) => t >= jump.land - 0.25);
  const isNew = landed && t < landed.land + 2.6;
  const pair = isNew ? Math.floor(landed.i / 2) * 2 : -1;
  const names = isNew ? NAMES.slice(pair, Math.min(landed.i + 1, jumps.length)).join("  +  ") : "";
  const box = find("landed");
  if (names && box.textContent !== names) box.textContent = names;
  box.classList.toggle("on", Boolean(names));
}

/** ?t=40&from=-60,2,30&to=-60,-10,90 looks from one place to another, in metres. */
function lookAround(camera) {
  const [from, to] = ["from", "to"].map((name) =>
    new THREE.Vector3().fromArray((settings.get(name) ?? "0,0,0").split(",").map(Number)),
  );
  camera.position.copy(from);
  camera.up.set(0, 1, 0);
  camera.fov = 55;
  camera.lookAt(to);
  camera.updateProjectionMatrix();
}

function stop() {
  if (!show) return;
  cancelAnimationFrame(show.request);
  show.dispose();
  show = null;
}

const nextPicture = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * Draws moments from all of it behind the menu before anything is timed. The first time something
 * is seen, the computer has to get it ready, and that says nothing about how well it plays.
 */
async function getReady(mine, from, until) {
  find("menu").hidden = false;
  find("result").textContent = "Gør klar …";
  await picturesAreHere();
  const moments = 24;
  for (let i = 0; i < moments; i++) {
    if (show !== mine) return false;
    mine.drawAt(from + ((until - from) * i) / (moments - 1));
    await nextPicture();
  }
  mine.drawAt(from);
  await nextPicture();
  return show === mine;
}

/** Plays from one time to another. Resolves with how smooth it was, or null if it was stopped. */
async function play(count, level, { from = 0, to } = {}) {
  stop();
  const mine = build(count, level);
  show = mine;
  const until = to ?? mine.length;
  const timer = new FrameTimer();
  if (!(await getReady(mine, from, until))) return null;
  find("menu").hidden = true;
  find("numbers").hidden = false;
  return new Promise((resolve) => {
    let start = null;
    let last = null;
    const frame = (now) => {
      if (show !== mine) return resolve(null);
      start ??= now;
      const t = from + (now - start) / 1000;
      if (last !== null) timer.add(now - last);
      last = now;
      mine.drawAt(Math.min(t, until));
      const { calls, triangles } = mine.renderer.info.render;
      find("numbers").textContent =
        `${timer.now()} billeder/s · langsomst ${timer.slowest()} · ${count} hoppere · detaljer: ${level} · ${calls} kald · ${Math.round(triangles / 1000)}k trekanter`;
      if (t < until) mine.request = requestAnimationFrame(frame);
      else resolve(timer.result());
      return undefined;
    };
    mine.request = requestAnimationFrame(frame);
  });
}

function graphicsCard() {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "ukendt";
}

function menu(text = "") {
  find("menu").hidden = false;
  find("numbers").hidden = true;
  find("result").textContent = text;
}

async function watch(count) {
  const result = await play(count, find("level").value);
  if (result)
    menu(
      `Sidste visning: ${result.average} billeder i sekundet i gennemsnit, ${result.slow} i den langsomste tyvendedel.`,
    );
}

/** Plays the hardest twenty seconds three times, with more to draw each time. */
async function measure() {
  const rows = [];
  for (const level of Object.keys(DETAIL)) {
    const result = await play(24, level, MEASURE);
    if (!result) return;
    rows.push(
      `${level.padEnd(7)} ${String(result.average).padStart(4)} i snit   ${String(result.slow).padStart(4)} i den langsomste tyvendedel   ${result.slow >= 30 ? "godt nok" : "for langsomt"}`,
    );
  }
  menu(
    [
      `24 hoppere, billeder i sekundet, ${innerWidth} x ${innerHeight}`,
      ...rows,
      `Grafikkort: ${graphicsCard()}`,
    ].join("\n"),
  );
}

find("one").addEventListener("click", () => watch(1));
find("class").addEventListener("click", () => watch(24));
find("measure").addEventListener("click", measure);
addEventListener("keydown", ({ key }) => {
  if (key === "Escape") {
    stop();
    menu();
  }
  if (key === "f") document.documentElement.requestFullscreen?.();
});

await Promise.all([loadJumper(), loadArea()]);
for (const button of document.querySelectorAll("button")) button.disabled = false;

// ?t=12&n=24 shows a single moment, for looking closely at it.
if (settings.has("t")) {
  show = build(Number(settings.get("n") ?? 1), settings.get("detail") ?? "mellem");
  find("menu").hidden = true;
  show.drawAt(Number(settings.get("t")));
  await picturesAreHere();
  show.drawAt(Number(settings.get("t")));
  // For making a film of it, one picture at a time.
  globalThis.drawAt = show.drawAt;
  document.title = "ready";
}
