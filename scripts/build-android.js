#!/usr/bin/env node
/**
 * Builds a versioned Android APK locally via EAS.
 *
 * Versioning follows semver as MAJOR.FEATURE.BUGFIX:
 *   - MAJOR   -> major release
 *   - FEATURE -> new feature published
 *   - BUGFIX  -> bug fix
 *
 * The version is read from app.json (expo.version) so it stays the single
 * source of truth, and the resulting APK is written to:
 *   build/track-rider-<version>.apk
 *
 * Usage:
 *   npm run build:android                       # uses 'preview' profile
 *   npm run build:android -- --profile production
 */

const { execSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const root = path.resolve(__dirname, "..");
const pkgJsonPath = path.join(root, "package.json");
const buildDir = path.join(root, "build");

const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
const pkgVersion = pkgJson?.version;

if (!pkgVersion || !/^\d+\.\d+\.\d+$/.test(pkgVersion)) {
  console.error(
    `[build-android] Invalid or missing version in package.json: ${pkgVersion}`
  );
  process.exit(1);
}

const version = pkgVersion;

const args = process.argv.slice(2);
const profileFlagIdx = args.indexOf("--profile");
const profile = profileFlagIdx !== -1 ? args[profileFlagIdx + 1] : "preview";

if (!fs.existsSync(buildDir)) {
  fs.mkdirSync(buildDir, { recursive: true });
}

const outputPath = path.join(buildDir, `track-rider-${version}.apk`);

/**
 * eas-cli requires Node >= 20. If the current Node is older, look for a
 * compatible Node installed via nvm and prepend its bin dir to PATH so the
 * `eas` shebang resolves to the right interpreter.
 */
function resolveNodeBinDir() {
  const [major] = process.versions.node.split(".").map(Number);
  if (major >= 20) return null;

  const nvmDir = process.env.NVM_DIR || path.join(os.homedir(), ".nvm");
  const versionsDir = path.join(nvmDir, "versions", "node");
  if (!fs.existsSync(versionsDir)) return null;

  const candidates = fs
    .readdirSync(versionsDir)
    .filter((v) => /^v\d+\.\d+\.\d+$/.test(v))
    .map((v) => ({ name: v, major: Number(v.slice(1).split(".")[0]) }))
    .filter((v) => v.major >= 20)
    .sort((a, b) => b.major - a.major);

  if (candidates.length === 0) return null;
  return path.join(versionsDir, candidates[0].name, "bin");
}

function findEasBinary(extraBinDir) {
  const candidates = [];
  if (extraBinDir) candidates.push(path.join(extraBinDir, "eas"));
  const which = spawnSync("which", ["eas"], { encoding: "utf8" });
  if (which.status === 0) candidates.push(which.stdout.trim());
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

const node20BinDir = resolveNodeBinDir();
const easBin = findEasBinary(node20BinDir);

if (!easBin) {
  console.error(
    "[build-android] eas-cli not found. Install it with: npm i -g eas-cli (requires Node >= 20)."
  );
  process.exit(1);
}

const env = { ...process.env };
if (node20BinDir) {
  env.PATH = `${node20BinDir}:${env.PATH || ""}`;
  console.log(`[build-android] Using Node from: ${node20BinDir}`);
}

console.log(`[build-android] App version: ${version}`);
console.log(`[build-android] Profile:     ${profile}`);
console.log(`[build-android] Output:      ${outputPath}`);
console.log(`[build-android] EAS CLI:     ${easBin}`);
console.log("");

const cmd = [
  JSON.stringify(easBin),
  "build",
  "--local",
  "--platform",
  "android",
  "--profile",
  profile,
  "--non-interactive",
  "--output",
  JSON.stringify(outputPath),
].join(" ");

try {
  execSync(cmd, { cwd: root, stdio: "inherit", env });
  console.log("");
  console.log(`[build-android] ✅ Built ${outputPath}`);
} catch (err) {
  console.error("[build-android] ❌ Build failed");
  process.exit(err.status || 1);
}
