// Letter Forge — the hand-in program (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ and screenshots/
// beside this file into the output directory and writes dossier.json there,
// the summary the judge reads, using the vendored make.fun dossier library.
// The output directory comes from --output, else MAKEFUN_OUTPUT_DIR, else
// /output. Run it with no arguments, exactly as the grader does:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));

// --output wins; otherwise the environment names the output directory;
// otherwise the grader's own /output.
function outputDir(): string {
  const flag = process.argv.indexOf("--output");
  if (flag >= 0 && process.argv[flag + 1]) return process.argv[flag + 1];
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

const out = outputDir();

mkdirSync(out, { recursive: true });
cpSync(join(repoRoot, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The gate's own caps, as the dossier library measures them: the judge's
// text is capped at 160 KiB, at most 4 screenshots of 256 KiB each, and
// game/ holds at most 993 entries and 48 MiB with no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  const shotCount = existsSync(join(out, "screenshots"))
    ? readdirSync(join(out, "screenshots")).filter((n) => !n.startsWith(".")).length
    : 0;
  console.log(`main.ts: wrote ${join(out, "dossier.json")} (game/ + ${shotCount} screenshot(s))`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("main.ts: no dossier.json written — the entry breaks a dossier cap:");
    for (const line of listRefusals(out, caps)) console.error("  " + line);
    console.error(`(buildDossier stopped at: ${err.message})`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

/**
 * Every cap the output breaks, one line each, so a local run names all of
 * them at once instead of only the first one buildDossier stops at.
 */
function listRefusals(outDir: string, limits: DossierCaps): string[] {
  const found: string[] = [];
  const fmt = (n: number) => n.toLocaleString("en-US");
  const gameDir = join(outDir, "game");
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const shown = rel ? `${rel}/${name}` : name;
      entries += 1;
      const st = statSync(path);
      if (st.isDirectory()) walk(path, shown);
      else bytes += st.size;
      if (Buffer.byteLength(shown) > GAME_PATH_MAX_BYTES) {
        found.push(`game/${shown} is a path of ${fmt(Buffer.byteLength(shown))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
      }
    }
  };
  try {
    walk(gameDir, "");
  } catch {
    found.push("game/ is missing or cannot be read");
  }
  if (entries > limits.game_max_files) {
    found.push(`game/ has ${fmt(entries)} files and directories (max ${fmt(limits.game_max_files)})`);
  }
  if (bytes > limits.game_max_bytes) {
    found.push(`game/'s files come to ${fmt(bytes)} bytes (max ${fmt(limits.game_max_bytes)})`);
  }
  try {
    const indexBytes = statSync(join(gameDir, "index.html")).size;
    if (indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  } catch {
    found.push("game/index.html is missing");
  }
  const shotsDir = join(outDir, "screenshots");
  try {
    const maxShots = Math.min(limits.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith("."))
      .sort();
    if (shots.length === 0) found.push("screenshots/ holds no image");
    if (shots.length > maxShots) found.push(`screenshots/ has ${fmt(shots.length)} files (max ${maxShots})`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) {
        found.push(`screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
    }
  } catch {
    found.push("screenshots/ is missing or cannot be read");
  }
  if (found.length === 0) found.push("the dossier library refused the entry (see its message above)");
  return found;
}
