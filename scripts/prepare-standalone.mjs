// Prepare the Next.js standalone output so it can be packaged into an exe.
//
// `next build` (output: "standalone") produces `.next/standalone/server.js`,
// but it does NOT copy the browser static assets (`.next/static`) there.
// Without them the packaged exe would serve an unstyled, non-interactive page.
// This script copies them into the standalone tree before pkg runs.

import { cpSync, existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");

function copyDir(src, dest) {
  if (!existsSync(src)) {
    console.log(`[prepare-standalone] skip (missing): ${path.relative(root, src)}`);
    return;
  }
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log(`[prepare-standalone] copied ${path.relative(root, src)} -> ${path.relative(root, dest)}`);
}

if (!existsSync(standalone)) {
  console.error("[prepare-standalone] .next/standalone not found — run `npm run build` first.");
  process.exit(1);
}

copyDir(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
copyDir(path.join(root, "public"), path.join(standalone, "public"));

// pkg config for the standalone tree. It is placed next to server.js so pkg
// auto-discovers it (findPkgrc looks in the entry's directory) and resolves
// the asset globs relative to the standalone folder.
const pkgrcSource = path.join(root, "scripts", "standalone.pkgrc.json");
if (existsSync(pkgrcSource)) {
  copyFileSync(pkgrcSource, path.join(standalone, ".pkgrc.json"));
  console.log("[prepare-standalone] wrote .pkgrc.json");
}

// Next's standalone server starts with `process.chdir(__dirname)`. Inside a
// pkg executable __dirname is a virtual path (/snapshot/...) and pkg's
// filesystem shim does not implement chdir, so it throws ENOENT. Next passes
// `dir` to the server explicitly, so the chdir is not needed — make it
// best-effort instead of fatal.
const serverJs = path.join(standalone, "server.js");
if (existsSync(serverJs)) {
  const original = readFileSync(serverJs, "utf8");
  const patched = original.replace(
    /process\.chdir\(__dirname\)/g,
    "try { process.chdir(__dirname) } catch { /* packaged exe: virtual path */ }"
  );
  if (patched !== original) {
    writeFileSync(serverJs, patched);
    console.log("[prepare-standalone] made process.chdir(__dirname) best-effort");
  }
}

console.log("[prepare-standalone] done");
