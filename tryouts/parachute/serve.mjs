// Shows the tryout on this computer only: node tryouts/parachute/serve.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const here = import.meta.dirname;
const three = join(here, "../../node_modules/three/build");
const port = Number(process.env.PORT ?? 4000);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  // Only plain file names, so nothing outside these two folders can be asked for.
  const [, folder, name] = /^\/(three\/)?([\w.-]*)$/.exec(pathname) ?? [];
  const file = join(folder ? three : here, name || "index.html");
  try {
    if (name === undefined || !TYPES[extname(file)]) throw new Error("not found");
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": TYPES[extname(file)], "Cache-Control": "no-store" });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}`));
