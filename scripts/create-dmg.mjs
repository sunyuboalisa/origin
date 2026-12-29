import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (process.platform !== "darwin") process.exit(0);

const { productName, version } = JSON.parse(readFileSync("desktop/package.json", "utf8"));
const app = `release/mac-universal/${productName}.app`;
const image = `release/Origin-${version}-mac-universal.dmg`;

function run(command, ...args) {
  console.log("+", command, ...args);
  execFileSync(command, args, { stdio: "inherit", timeout: 600_000, killSignal: "SIGKILL" });
}

const executable = execFileSync("/usr/libexec/PlistBuddy", [
  "-c", "Print :CFBundleExecutable", `${app}/Contents/Info.plist`,
], { encoding: "utf8" }).trim();
run("lipo", `${app}/Contents/MacOS/${executable}`, "-verify_arch", "x86_64", "arm64");
run("codesign", "--verify", "--deep", "--verbose", app);

const stage = mkdtempSync(join(tmpdir(), "origin-dmg-"));
try {
  run("ditto", app, join(stage, `${productName}.app`));
  symlinkSync("/Applications", join(stage, "Applications"));
  run("hdiutil", "create", "-ov", "-volname", productName, "-srcfolder", stage,
    "-fs", "HFS+", "-format", "UDZO", image);
  run("hdiutil", "verify", image);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
