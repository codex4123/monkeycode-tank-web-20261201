import { cp, mkdir, readFile, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
if (!html.includes("f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b")) throw new Error("Workflow marker missing from build");
console.log("Static build created in dist/.");
