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
// Node 22's require() prefers the "module-sync" export condition (ESM), while
// pkg's bundler resolves the "require" condition (CJS). For @swc/helpers that
// mismatch makes the packaged exe look for an ESM file that was never bundled.
// Normalize its exports to the CJS target so both resolve the same file.
const helpersPkgPath = path.join(standalone, "node_modules", "@swc", "helpers", "package.json");
if (existsSync(helpersPkgPath)) {
  const helpersPkg = JSON.parse(readFileSync(helpersPkgPath, "utf8"));
  let changed = false;
  if (helpersPkg.exports && typeof helpersPkg.exports === "object") {
    for (const key of Object.keys(helpersPkg.exports)) {
      const value = helpersPkg.exports[key];
      if (value && typeof value === "object" && typeof value.default === "string") {
        helpersPkg.exports[key] = value.default;
        changed = true;
      }
    }
  }
  if (changed) {
    writeFileSync(helpersPkgPath, JSON.stringify(helpersPkg, null, 2));
    console.log("[prepare-standalone] normalized @swc/helpers exports to the CJS build");
  }
}

const serverJs = path.join(standalone, "server.js");
if (existsSync(serverJs)) {
  const original = readFileSync(serverJs, "utf8");

  // Skip files that were already patched so re-running this script is safe.
  if (original.includes("algammal-pkg-shim")) {
    console.log("[prepare-standalone] server.js already patched");
  } else {
    const shim = `// algammal-pkg-shim: adaptations for running inside a pkg executable.
const __algammalDir = __dirname;
const __algammalModule = require("module");
const __algammalOriginalLoad = __algammalModule._load;
__algammalModule._load = function (request, parent, isMain) {
  if (request === "inspector" || request === "node:inspector") {
    return { url: () => undefined, Session: class {} };
  }
  return __algammalOriginalLoad.apply(this, arguments);
};
// pkg mounts the app at an absolute virtual path (e.g. C:\\snapshot\\...).
// Next derives a relative project dir from process.cwd(); when cwd lives on a
// different Windows drive that "relative" path is absolute again and the
// rejoin produces a garbage path. Report the app directory as the cwd instead.
process.cwd = function () { return __algammalDir; };
// Open the app in the default browser once it is up. Only when running as the
// packaged exe from an interactive console (isTTY), so CI runners and
// redirected output never trigger a browser.
if (process.pkg) {
  var __algammalPort = parseInt(process.env.PORT, 10) || 3000;
  setTimeout(function () {
    try {
      if (process.env.ALGAMMAL_NO_OPEN || !process.stdout.isTTY) return;
      var __algammalUrl = 'http://localhost:' + __algammalPort;
      require('child_process').exec(
        process.platform === 'win32'
          ? 'start "" "' + __algammalUrl + '"'
          : process.platform === 'darwin'
          ? 'open "' + __algammalUrl + '"'
          : 'xdg-open "' + __algammalUrl + '"'
      );
    } catch (e) {}
  }, 1500);
}

`;
    const patched = shim +
      original.replace(
        /process\.chdir\(__dirname\)/g,
        "try { process.chdir(__dirname) } catch { /* packaged exe: virtual path */ }"
      );
    writeFileSync(serverJs, patched);
    console.log("[prepare-standalone] injected pkg compatibility shim into server.js");
  }
}

console.log("[prepare-standalone] done");
