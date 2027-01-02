// Shows the tryout on this computer only: node tryouts/parachute/serve.mjs
import { createServer } from "node:http";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { extname, join, relative, sep } from "node:path";

const here = import.meta.dirname;
const root = join(here, "../..");
const three = join(root, "node_modules/three");
const port = Number(process.env.PORT ?? 4000);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".ts": "text/javascript; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".jpg": "image/jpeg",
  ".json": "application/json",
};

/** Every address there is, and its file. It is made once, so nothing else can ever be asked for. */
const files = new Map();
for (const [start, folder] of [
  ["/", here],
  ["/three/", join(three, "build")],
  ["/addons/", join(three, "examples/jsm")],
  ["/", join(root, "public")],
  ["/film/", join(root, "src/shows/parachute")],
  // Where the film gets how a table stands from.
  ["/room/", join(root, "src/room")],
]) {
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !TYPES[extname(entry.name)]) continue;
    const file = join(entry.parentPath, entry.name);
    // The film's files import each other without an ending.
    const address = relative(folder, file).split(sep).join("/").replace(/\.ts$/, "");
    files.set(start + address, file);
  }
}
files.set("/", files.get("/index.html"));

createServer(async (request, response) => {
  const file = files.get((request.url ?? "/").split("?")[0]);
  const body = file && (await readFile(file).catch(() => null));
  if (!body) return response.writeHead(404).end("Not found");
  const isTypeScript = extname(file) === ".ts";
  response.writeHead(200, { "Content-Type": TYPES[extname(file)], "Cache-Control": "no-store" });
  return response.end(isTypeScript ? stripTypeScriptTypes(body.toString()) : body);
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}`));
