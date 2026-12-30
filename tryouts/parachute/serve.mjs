// Shows the tryout on this computer only: node tryouts/parachute/serve.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const here = import.meta.dirname;
const three = join(here, "../../node_modules/three");
const FOLDERS = {
  three: join(three, "build"),
  addons: join(three, "examples/jsm"),
  assets: join(here, "assets"),
};
const port = Number(process.env.PORT ?? 4000);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".jpg": "image/jpeg",
};

/** The file for an address, or null. Only plain names, so nothing outside the folders can be asked for. */
function fileFor(address) {
  const path = (address ?? "/").split("?")[0].slice(1) || "index.html";
  if (!/^([\w-]+\/)*[\w-]+(\.[\w-]+)*$/.test(path) || !TYPES[extname(path)]) return null;
  const [first, ...rest] = path.split("/");
  if (rest.length === 0) return join(here, first);
  return Object.hasOwn(FOLDERS, first) ? join(FOLDERS[first], ...rest) : null;
}

createServer(async (request, response) => {
  const file = fileFor(request.url);
  const body = file && (await readFile(file).catch(() => null));
  if (!body) return response.writeHead(404).end("Not found");
  response.writeHead(200, { "Content-Type": TYPES[extname(file)], "Cache-Control": "no-store" });
  return response.end(body);
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}`));
