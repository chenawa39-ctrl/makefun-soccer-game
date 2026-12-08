// Validate the Riverside Rovers entry before publishing it with the make.fun kit.
import {
  chmodSync, cpSync, lstatSync, mkdirSync, mkdtempSync, readdirSync,
  realpathSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOT_IMAGES } from './screenshots-data.ts';
import { buildDossier, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, readGameTree } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);

function imageDimensions(bytes: Buffer, png: boolean, label: string) {
  if (png) {
    if (bytes.length < 33 || bytes.readUInt32BE(8) !== 13 || bytes.toString('ascii', 12, 16) !== 'IHDR') {
      throw new Error(`${label} has no valid PNG IHDR chunk`);
    }
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }

  let offset = 2;
  while (offset < bytes.length && bytes[offset] === 0xff) {
    // JPEG permits repeated FF fill bytes before a marker.
    while (bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) break;
    const marker = bytes[offset++];
    if (marker === 0x00 || marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) break;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) break;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (length < 8) break;
      return { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3) };
    }
    offset += length;
  }
  throw new Error(`${label} has no valid JPEG SOF0, SOF1, or SOF2 frame header`);
}

function validateGame() {
  const tree = readGameTree(join(here, 'game'), {
    game_max_files: caps.game_max_files,
    game_path_max_bytes: caps.game_path_max_bytes,
  });
  const index = tree.files.find(file => file.path === 'index.html');
  if (!index) throw new Error('game/index.html must exist as a regular file');
  if (index.bytes > INDEX_HTML_MAX_BYTES) {
    throw new Error(`game/index.html is ${index.bytes} bytes (limit ${INDEX_HTML_MAX_BYTES})`);
  }

  const oversized = tree.files.find(file => file.bytes > caps.game_max_bytes);
  if (oversized) {
    throw new Error(`game/${oversized.path} is ${oversized.bytes} bytes (game/ budget ${caps.game_max_bytes})`);
  }
  if (tree.totalBytes > caps.game_max_bytes) {
    let total = 0;
    for (const file of tree.files) {
      total += file.bytes;
      if (total > caps.game_max_bytes) {
        throw new Error(`game/${file.path} puts game/ over its ${caps.game_max_bytes}-byte budget (${tree.totalBytes} bytes total)`);
      }
    }
  }
}

function decodeScreenshots() {
  if (SHOT_IMAGES.length === 0) throw new Error('screenshots/ must contain at least one PNG or JPEG file');
  if (SHOT_IMAGES.length > caps.screenshots.max) {
    throw new Error(`screenshots/ has ${SHOT_IMAGES.length} images (limit ${caps.screenshots.max}): ${SHOT_IMAGES.map(image => image.name).join(', ')}`);
  }

  const names = new Set<string>();
  const dimensionMismatches: string[] = [];
  const images = SHOT_IMAGES.map(({ name, base64 }) => {
    const label = `screenshots/${name}`;
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      throw new Error(`${label} has an invalid dossier image filename`);
    }
    if (names.has(name)) throw new Error(`${label} is listed more than once`);
    names.add(name);
    const extension = extname(name).toLowerCase();
    if (!/^\.(png|jpg|jpeg)$/.test(extension)) {
      throw new Error(`${label} must have a PNG or JPEG extension`);
    }
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.length >= caps.screenshots.max_bytes) {
      throw new Error(`${label} is ${bytes.length} bytes (must be under ${caps.screenshots.max_bytes})`);
    }
    const signature = extension === '.png' ? pngSignature : jpegSignature;
    if (!bytes.subarray(0, signature.length).equals(signature)) {
      throw new Error(`${label} has a ${extension} extension but its file signature does not match`);
    }
    const { width, height } = imageDimensions(bytes, extension === '.png', label);
    if (width !== 1280 || height !== 720) {
      dimensionMismatches.push(`${label} is ${width}x${height}`);
    }
    return { name, bytes };
  });
  if (dimensionMismatches.length > 0) {
    throw new Error(`${dimensionMismatches.join(', ')} (must be 1280x720)`);
  }
  return images;
}

function containsPath(parent: string, child: string) {
  const path = relative(parent, child);
  return path === '' || (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep));
}

function setTreeModes(path: string, includeFiles: boolean) {
  const entry = lstatSync(path);
  if (entry.isDirectory()) {
    chmodSync(path, 0o755);
    for (const name of readdirSync(path)) setTreeModes(join(path, name), includeFiles);
  } else if (includeFiles && entry.isFile()) {
    chmodSync(path, 0o644);
  }
}

function clearOutput(dir: string) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    setTreeModes(path, false);
    rmSync(path, { recursive: true, force: true });
  }
}

function packageEntry() {
  let images;
  try {
    validateGame();
    images = decodeScreenshots();
  } catch (err) {
    throw new Error(`Pre-flight failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // Guard both the supplied output path and its resolved location before publication.
  const source = realpathSync(here);
  function checkOutput(path: string) {
    if (containsPath(path, source) || containsPath(source, path)) {
      throw new Error('MAKEFUN_OUTPUT_DIR must be separate from the checkout and its game and screenshot folders');
    }
  }
  checkOutput(out);
  mkdirSync(out, { recursive: true, mode: 0o755 });
  const outputPath = realpathSync(out);
  checkOutput(outputPath);
  const tempPath = realpathSync(tmpdir());
  if (containsPath(outputPath, tempPath) || containsPath(source, tempPath)) {
    throw new Error('The OS temporary directory must be outside the output directory and checkout');
  }

  const staging = mkdtempSync(join(tmpdir(), 'riverside-entry-'));
  try {
    cpSync(join(here, 'game'), join(staging, 'game'), { recursive: true });
    mkdirSync(join(staging, 'screenshots'));
    for (const { name, bytes } of images) writeFileSync(join(staging, 'screenshots', name), bytes);

    setTreeModes(staging, true);
    const dossier = join(staging, 'dossier.json');
    writeFileSync(dossier, buildDossier(staging, caps));
    chmodSync(dossier, 0o644);
    clearOutput(out);
    for (const name of readdirSync(staging)) {
      cpSync(join(staging, name), join(out, name), { recursive: true });
    }
    for (const name of readdirSync(out)) setTreeModes(join(out, name), true);
    console.log(`Packaged ${images.length} screenshots and dossier.json in ${out}`);
  } finally {
    setTreeModes(staging, false);
    rmSync(staging, { recursive: true, force: true });
  }
}

try {
  packageEntry();
} catch (err) {
  console.error(`main.ts: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
