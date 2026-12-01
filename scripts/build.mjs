import { cp, mkdir, readFile, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
const traceMarkers = [
  "f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b",
  "fb21c06e-c79b-4474-979e-cbbb68af72ee",
  "b632b979c1d9819358baf54e8278ae7eb141ee251b418fe907b8540df9d2c083",
];
for (const marker of traceMarkers) {
  if (!html.includes(marker)) throw new Error(`Trace marker missing from build: ${marker}`);
}
console.log("Static build created in dist/.");
