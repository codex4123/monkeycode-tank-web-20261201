import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory() ? filesIn(join(directory, entry.name)) : [join(directory, entry.name)]));
  return nested.flat();
}

const files = (await Promise.all([filesIn("src"), filesIn("scripts"), filesIn("tests")])).flat().filter((file) => extname(file) === ".js" || extname(file) === ".mjs");
for (const file of files) {
  const source = await readFile(file, "utf8");
  if (/\t/.test(source)) throw new Error(`${file}: tab character found`);
  if (file.startsWith("src") && /console\.log/.test(source)) throw new Error(`${file}: console.log found`);
  if (file.startsWith("src") && /\bdebugger\b/.test(source)) throw new Error(`${file}: debugger statement found`);
}
console.log(`Lint passed for ${files.length} files.`);
