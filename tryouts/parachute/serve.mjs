// Shows the tryout on this computer only: node tryouts/parachute/serve.mjs
import { createServer } from "node:http";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";

const here = import.meta.dirname;
const three = join(here, "../../node_modules/three");
const port = Number(process.env.PORT ?? 4000);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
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
]) {
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !TYPES[extname(entry.name)]) continue;
    const file = join(entry.parentPath, entry.name);
    files.set(start + relative(folder, file).split(sep).join("/"), file);
  }
}
files.set("/", files.get("/index.html"));

createServer(async (request, response) => {
  const file = files.get((request.url ?? "/").split("?")[0]);
  const body = file && (await readFile(file).catch(() => null));
  if (!body) return response.writeHead(404).end("Not found");
  response.writeHead(200, { "Content-Type": TYPES[extname(file)], "Cache-Control": "no-store" });
  return response.end(body);
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}`));
