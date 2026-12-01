import { cp, mkdir, readFile, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
const traceMarkers = [
  "f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b",
  "ee4fc707-9d95-4098-b92b-2be499a0b590",
  "b6bc0eaac213ecdcff74bf6475eaf26778d3993ddb2274d38e61fe42ad70e943",
];
for (const marker of traceMarkers) {
  if (!html.includes(marker)) throw new Error(`Trace marker missing from build: ${marker}`);
}
console.log("Static build created in dist/.");
