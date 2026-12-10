// Builds dist/job-fit-extension.zip with only the files Chrome needs.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { ZIP_FILES } from "./zip-files.js";

mkdirSync("dist", { recursive: true });
rmSync("dist/job-fit-extension.zip", { force: true });
// bsdtar ships with Windows 10+ and macOS; -a picks zip from the extension.
execFileSync("tar", ["-a", "-c", "-f", "dist/job-fit-extension.zip", ...ZIP_FILES], { stdio: "inherit" });
console.log("dist/job-fit-extension.zip");
