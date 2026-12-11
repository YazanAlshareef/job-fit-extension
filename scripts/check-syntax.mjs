// Syntax-check every tracked .js/.mjs file with `node --check`.
// Catches errors in files the tests never import (UI scripts, build scripts).
import { execFileSync } from "node:child_process";

const files = execFileSync("git", ["ls-files", "*.js", "*.mjs"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

for (const file of files) {
  execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
}
console.log(`Syntax OK: ${files.length} files`);
