import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const root = process.env.SERVE_ROOT || "dist";
const port = Number(process.env.PORT || 4173);
const types = { ".css": "text/css", ".html": "text/html; charset=utf-8", ".js": "text/javascript" };

createServer((request, response) => {
  const requested = request.url === "/" ? "/index.html" : request.url.split("?")[0];
  const file = normalize(join(root, requested));
  if (!file.startsWith(normalize(root)) || !statSafe(file)) {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  createReadStream(file).pipe(response);
}).listen(port, "0.0.0.0", () => console.log(`Tank game listening on 0.0.0.0:${port}`));

function statSafe(file) {
  try { return statSync(file).isFile(); } catch { return false; }
}
