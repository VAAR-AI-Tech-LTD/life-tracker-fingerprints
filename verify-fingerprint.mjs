// Checks a live site against a published fingerprint (encryption spec §11a.1): downloads
// /fingerprint.json and every file it lists, recomputes each file's SHA-256 and the fingerprint,
// and compares it with the published one you give (FINGERPRINTS.md).
//
//   node verify-fingerprint.mjs <site-url> <published-fingerprint>
//
// Exit 0: every file matches the published fingerprint. Exit 1: something doesn't match.
// Exit 2: no published fingerprint given — the site only agrees with its own list, which proves
// nothing on its own, so it prints the fingerprint to compare by hand.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FINGERPRINT_FILE, fingerprintOf, sha256Hex } from "./fingerprint-core.mjs";

const HEX64 = /^[0-9a-f]{64}$/;

/** A path inside the site: relative, no scheme, no "..", no backslashes. */
function onSite(path) {
  return typeof path === "string" && path !== "" && !path.startsWith("/") && !path.includes("://") &&
    !path.includes("\\") && !path.split("/").includes("..");
}

/**
 * Checks `manifest` using `download(path)` for each listed file's bytes. `ok` only when nothing is
 * wrong and the fingerprint was compared with (and matches) the published `expected`.
 */
export async function verifyManifest(manifest, download, expected) {
  const problems = [];
  if (manifest?.algorithm !== "sha256") problems.push("fingerprint.json isn't a sha256 manifest");
  const files = Array.isArray(manifest?.files) ? manifest.files : [];
  for (const f of files) {
    if (!onSite(f?.path)) problems.push(`fingerprint.json lists a path that isn't on this site: ${f?.path}`);
    else if (!HEX64.test(f?.sha256 ?? "")) problems.push(`fingerprint.json has no valid hash for ${f.path}`);
  }
  const fingerprint = String(manifest?.fingerprint ?? "");
  if (problems.length === 0) {
    if (fingerprintOf(files) !== fingerprint) problems.push("the published fingerprint doesn't match its file list");
    if (expected && expected.toLowerCase() !== fingerprint)
      problems.push(`fingerprint ${fingerprint} isn't the expected ${expected.toLowerCase()}`);
    for (const file of files) {
      let bytes;
      try {
        bytes = await download(file.path);
      } catch (err) {
        problems.push(`${file.path}: couldn't download (${err instanceof Error ? err.message : String(err)})`);
        continue;
      }
      if (sha256Hex(bytes) !== file.sha256) problems.push(`${file.path}: contents don't match`);
    }
  }
  const comparedWithPublished = Boolean(expected);
  return { ok: problems.length === 0 && comparedWithPublished, fingerprint, problems, comparedWithPublished };
}

/** What to print and the exit code. Never claims a match without the published fingerprint. */
export function verdict(result) {
  if (result.problems.length > 0)
    return { exitCode: 1, lines: [...result.problems.map((p) => `✗ ${p}`), "✗ This site doesn't match."] };
  if (result.comparedWithPublished) return { exitCode: 0, lines: ["✓ Every file matches the published fingerprint."] };
  return {
    exitCode: 2,
    lines: [
      "Every file matches this site's own list, but that alone doesn't show the site is genuine.",
      "Compare this fingerprint with the published list (FINGERPRINTS.md), or run again with it:",
      "  node verify-fingerprint.mjs <site-url> <published-fingerprint>",
    ],
  };
}

async function get(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [site, expected] = process.argv.slice(2);
  if (!site) {
    console.error("Usage: node verify-fingerprint.mjs <site-url> <published-fingerprint>");
    process.exit(1);
  }
  const base = new URL("/", site);
  const manifest = JSON.parse(new TextDecoder().decode(await get(new URL(FINGERPRINT_FILE, base))));
  const result = await verifyManifest(manifest, (path) => get(new URL(path, base)), expected);
  console.log(`Fingerprint: ${result.fingerprint} (${Array.isArray(manifest.files) ? manifest.files.length : 0} files)`);
  const { exitCode, lines } = verdict(result);
  for (const line of lines) (exitCode === 1 ? console.error : console.log)(line);
  process.exit(exitCode);
}
