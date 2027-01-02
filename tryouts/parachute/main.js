// Plays the film in src/shows/parachute with made-up names, and measures how smooth it is.
import { fetchFiles, openFilm } from "film";
import { FrameTimer } from "./frame-timer.js";
import { NAMES } from "./names.js";
import { planOf } from "./rooms.js";

const LEVELS = { lav: "low", mellem: "middle", høj: "high" };
/** The part with most to draw: everyone in the air over the city, and the first ones landing. */
const MEASURE = { from: 15, until: 35 };

const find = (id) => document.getElementById(id);
const settings = new URLSearchParams(location.search);
const files = await fetchFiles();
let film = null;

function open(count, level) {
  stop();
  film = openFilm(files, planOf(find("room").value, NAMES.slice(0, count)), {
    place: find("stage"),
    level: LEVELS[level],
    onWords: (words) => tell(words, count),
  });
  return film;
}

/** The words on top of the picture: how many are still in the air, and who has just landed. */
function tell({ inAir, landed }, count) {
  find("in-air").textContent = inAir > 0 && count > 1 ? `${inAir} i luften` : "";
  const names = landed.join("  +  ");
  const box = find("landed");
  if (names && box.textContent !== names) box.textContent = names;
  box.classList.toggle("on", Boolean(names));
}

function stop() {
  film?.stop();
  film = null;
}

/** Plays from one time to another. Resolves with how smooth it was, or null if it was stopped. */
async function play(count, level, part = {}) {
  const mine = open(count, level);
  const timer = new FrameTimer();
  // Behind the menu, before anything is timed: getting ready says nothing about how well it plays.
  find("menu").hidden = false;
  find("result").textContent = "Gør klar …";
  if ((await mine.getReady(part)) !== "ended") return null;
  find("menu").hidden = true;
  find("numbers").hidden = false;
  const onPicture = (milliseconds) => {
    timer.add(milliseconds);
    const { calls, triangles } = mine.drawn();
    find("numbers").textContent =
      `${timer.now()} billeder/s · langsomst ${timer.slowest()} · ${count} hoppere · detaljer: ${level} · ${calls} kald · ${Math.round(triangles / 1000)}k trekanter`;
  };
  return (await mine.play({ ...part, onPicture })) === "ended" ? timer.result() : null;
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
  for (const level of Object.keys(LEVELS)) {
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
for (const button of document.querySelectorAll("button")) button.disabled = false;

// ?t=12&n=24 shows a single moment, for looking closely at it. With &from=-60,2,30&to=-60,-10,90 it is
// seen from one place to another, in metres.
if (settings.has("room")) find("room").value = settings.get("room");
if (settings.has("t")) {
  const place = (name) => (settings.get(name) ?? "0,0,0").split(",").map(Number);
  const view = settings.has("from") ? { from: place("from"), to: place("to") } : undefined;
  const t = Number(settings.get("t"));
  open(Number(settings.get("n") ?? 1), settings.get("detail") ?? "mellem");
  find("menu").hidden = true;
  await film.getReady({ from: t, until: t });
  film.drawAt(t, view);
  // For making a film of it, one picture at a time.
  globalThis.drawAt = (moment) => film.drawAt(moment, view);
  document.title = "ready";
}
