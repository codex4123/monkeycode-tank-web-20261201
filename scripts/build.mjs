import { cp, mkdir, readFile, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
const traceMarkers = [
  "f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b",
  "39b535cb-5eec-43d5-8004-19046e3ce69d",
  "c514404f9a145b418236006987cb3269b60044ffba61eb981815aee02df7e372",
];
for (const marker of traceMarkers) {
  if (!html.includes(marker)) throw new Error(`Trace marker missing from build: ${marker}`);
}
console.log("Static build created in dist/.");
