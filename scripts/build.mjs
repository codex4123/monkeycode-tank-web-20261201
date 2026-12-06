import { cp, mkdir, readFile } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html", { force: true });
await mkdir("dist/src", { recursive: true });
await cp("src", "dist/src", { recursive: true, force: true });
const html = await readFile("dist/index.html", "utf8");
const traceMarkers = [
  "f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b",
  "4135263f-5e24-4b7d-b2dc-32e7c7a2cb5c",
  "e92f7254bc0d8e9e68264011725d15611717092fccfaaef9cd0ac2246b1496cf",
];
for (const marker of traceMarkers) {
  if (!html.includes(marker)) throw new Error(`Trace marker missing from build: ${marker}`);
}
console.log("Static build created in dist/.");
