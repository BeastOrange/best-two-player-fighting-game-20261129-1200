/**
 * Entrypoint for Ember Clash make.fun submission.
 * Packages the game and screenshots into the output directory and generates dossier.json.
 */

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Resolve project base directory and destination output directory
const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Prepare output tree
mkdirSync(destDir, { recursive: true });

// Transfer static game assets and code
const srcGame = join(projectRoot, 'game');
const destGame = join(destDir, 'game');
cpSync(srcGame, destGame, { recursive: true });

// Transfer visual renders
const srcShots = join(projectRoot, 'screenshots');
const destShots = join(destDir, 'screenshots');
mkdirSync(destShots, { recursive: true });
if (existsSync(srcShots)) {
  cpSync(srcShots, destShots, { recursive: true });
}

// Bounty specifications and resource caps
const submissionCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Generate and record submission dossier
try {
  const dossierBytes = buildDossier(destDir, submissionCaps);
  writeFileSync(join(destDir, 'dossier.json'), dossierBytes);
} catch (error) {
  if (error instanceof DossierError) {
    reportDossierRefusals(destDir, submissionCaps, error);
    process.exitCode = 1;
  } else {
    throw error;
  }
}

/**
 * Diagnostic helper to identify and log all dossier validation failures.
 */
function reportDossierRefusals(
  targetDir: string,
  caps: DossierCaps,
  triggerErr: DossierError
): void {
  const issues: string[] = [];
  const fmt = (n: number) => n.toLocaleString('en-US');

  // Audit game directory
  const gameFolder = join(targetDir, 'game');
  let gameStatOk = false;
  try {
    gameStatOk = lstatSync(gameFolder).isDirectory();
  } catch {
    gameStatOk = false;
  }

  if (!gameStatOk) {
    issues.push('dossier: game/ directory is missing or inaccessible');
  } else {
    let totalEntries = 0;
    let totalBytes = 0;
    const pathsToExplore: string[] = [''];
    let foundIndex = false;

    while (pathsToExplore.length > 0) {
      const currentRel = pathsToExplore.pop()!;
      const currentFull = currentRel === '' ? gameFolder : join(gameFolder, currentRel);

      let dirItems: string[] = [];
      try {
        dirItems = readdirSync(currentFull);
      } catch {
        issues.push(`dossier: unable to read directory game/${currentRel}`);
        continue;
      }

      for (const item of dirItems) {
        totalEntries++;
        const itemRel = currentRel === '' ? item : `${currentRel}/${item}`;
        const itemFull = join(gameFolder, itemRel);

        const byteLen = Buffer.byteLength(itemRel, 'utf8');
        const maxPathLen = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
        if (byteLen > maxPathLen) {
          issues.push(
            `dossier cap: game/${itemRel} path exceeds maximum length (${fmt(byteLen)} > ${fmt(maxPathLen)} bytes)`
          );
        }

        try {
          const st = lstatSync(itemFull);
          if (st.isSymbolicLink()) {
            issues.push(`dossier: game/${itemRel} is a forbidden symbolic link`);
          } else if (st.isDirectory()) {
            pathsToExplore.push(itemRel);
          } else if (st.isFile()) {
            totalBytes += st.size;
            if (itemRel === 'index.html') {
              foundIndex = true;
              if (st.size > INDEX_HTML_MAX_BYTES) {
                issues.push(
                  `dossier cap: game/index.html size (${fmt(st.size)} bytes) exceeds limit (${fmt(INDEX_HTML_MAX_BYTES)} bytes)`
                );
              }
            }
          }
        } catch {
          issues.push(`dossier: failed to stat game/${itemRel}`);
        }
      }
    }

    if (!foundIndex) {
      issues.push('dossier: game/index.html is missing at the game root');
    }

    const maxFiles = caps.game_max_files ?? Infinity;
    if (totalEntries > maxFiles) {
      issues.push(
        `dossier cap: game/ contains ${fmt(totalEntries)} entries, exceeding cap of ${fmt(maxFiles)}`
      );
    }

    const maxBytes = caps.game_max_bytes ?? Infinity;
    if (totalBytes > maxBytes) {
      issues.push(
        `dossier cap: game/ total size is ${fmt(totalBytes)} bytes, exceeding cap of ${fmt(maxBytes)} bytes`
      );
    }
  }

  // Audit screenshots directory
  const shotsFolder = join(targetDir, 'screenshots');
  let shotsStatOk = false;
  try {
    shotsStatOk = lstatSync(shotsFolder).isDirectory();
  } catch {
    shotsStatOk = false;
  }

  if (!shotsStatOk) {
    issues.push('dossier: screenshots/ directory is missing');
  } else {
    let shotNames: string[] = [];
    try {
      shotNames = readdirSync(shotsFolder)
        .filter((f) => !f.startsWith('.'))
        .sort();
    } catch {
      issues.push('dossier: failed to list screenshots/');
    }

    const maxCount = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxImgBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);

    if (shotNames.length === 0) {
      issues.push('dossier: screenshots/ contains no images');
    } else if (shotNames.length > maxCount) {
      issues.push(
        `dossier cap: screenshots/ contains ${shotNames.length} files (maximum allowed is ${maxCount})`
      );
    }

    for (const name of shotNames) {
      const fullPath = join(shotsFolder, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        issues.push(`dossier: invalid screenshot filename screenshots/${name}`);
      }

      try {
        const st = lstatSync(fullPath);
        if (st.size > maxImgBytes) {
          issues.push(
            `dossier cap: screenshots/${name} is ${fmt(st.size)} bytes (maximum is ${fmt(maxImgBytes)} bytes)`
          );
        }

        const fd = openSync(fullPath, 'r');
        const header = Buffer.alloc(8);
        try {
          const bytesRead = readSync(fd, header, 0, 8, 0);
          const isPng =
            bytesRead >= 8 &&
            header[0] === 0x89 &&
            header[1] === 0x50 &&
            header[2] === 0x4e &&
            header[3] === 0x47 &&
            header[4] === 0x0d &&
            header[5] === 0x0a &&
            header[6] === 0x1a &&
            header[7] === 0x0a;
          const isJpg =
            bytesRead >= 3 &&
            header[0] === 0xff &&
            header[1] === 0xd8 &&
            header[2] === 0xff;

          if (!isPng && !isJpg) {
            issues.push(`dossier: screenshots/${name} is not a valid PNG or JPEG image`);
          }
        } finally {
          closeSync(fd);
        }
      } catch {
        issues.push(`dossier: unable to inspect screenshots/${name}`);
      }
    }
  }

  if (issues.length === 0) {
    issues.push(`dossier refusal: ${triggerErr.message}`);
  }

  console.error(['Submission Dossier Refusal Report:', ...issues.map((msg) => ` - ${msg}`)].join('\n'));
}
