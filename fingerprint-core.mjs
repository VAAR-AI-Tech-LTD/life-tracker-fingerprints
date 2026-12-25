// The build fingerprint (encryption spec §11a.1): SHA-256 over the sorted lines
// `${path} ${sha256(file)}\n` of every file in the client output, leaving out fingerprint.json
// itself and Cloudflare's config files (never served). Plain JavaScript so the build can run it
// with node alone. Types: fingerprint-core.d.mts.
import { createHash } from "node:crypto";

export const FINGERPRINT_FILE = "fingerprint.json";

/** Files in the client output that are never served as they are: Cloudflare's own config. */
const NOT_SERVED = new Set(["_headers", "_redirects", "_routes.json", "_worker.js"]);

export function isFingerprinted(path) {
  return path !== FINGERPRINT_FILE && !NOT_SERVED.has(path);
}

export function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Sorted by path in code-unit order, the same on every machine and locale. */
export function sortFiles(files) {
  return [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

export function fingerprintOf(files) {
  return sha256Hex(sortFiles(files).map((f) => `${f.path} ${f.sha256}\n`).join(""));
}

/** The manifest for client files given as `{ path, bytes }` (paths relative, "/"-separated). */
export function buildManifest(entries) {
  const files = sortFiles(
    entries.filter((e) => isFingerprinted(e.path)).map((e) => ({ path: e.path, sha256: sha256Hex(e.bytes) })),
  );
  return { algorithm: "sha256", fingerprint: fingerprintOf(files), files };
}
