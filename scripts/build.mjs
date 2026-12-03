import { cp, mkdir, readFile, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
const traceMarkers = [
  "f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b",
  "ce630ac6-adac-4b5b-a89e-bb14f08c1b73",
  "7a0d6a9bcedf9c4d21232d324ac25d601107f68c3cee5c16a995533d317aab6e",
];
for (const marker of traceMarkers) {
  if (!html.includes(marker)) throw new Error(`Trace marker missing from build: ${marker}`);
}
console.log("Static build created in dist/.");
