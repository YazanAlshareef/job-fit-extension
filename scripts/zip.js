// Builds dist/job-fit-extension.zip with only the files Chrome needs.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { ZIP_FILES } from "./zip-files.js";

const out = "dist/job-fit-extension.zip";
mkdirSync("dist", { recursive: true });
rmSync(out, { force: true });
if (process.platform === "win32") {
  // Windows 10+ ships bsdtar, where -a picks zip from the extension.
  execFileSync("tar", ["-a", "-c", "-f", out, ...ZIP_FILES], { stdio: "inherit" });
} else {
  // GNU tar ignores .zip and writes a tar file, so use zip on macOS and Linux.
  execFileSync("zip", ["-r", "-q", out, ...ZIP_FILES], { stdio: "inherit" });
}
console.log(out);
