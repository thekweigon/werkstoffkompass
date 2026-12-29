// Build id shipped as dist/build-id.json (ADR-0013, US-023). The only module that knows the format: used by the
// build plugin (vite.config.ts) and by deploy.sh, so producer and checker cannot drift apart. Node built-ins only.
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

export const BUILD_ID_FILE = 'build-id.json';

const MAX_BYTES = 256;
const KEYS = ['commit', 'version', 'dirty'];
const COMMIT = /^[0-9a-f]{40}$/;
const VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

/** @typedef {{ commit: string | null, version: string, dirty: boolean }} BuildId */
/** @typedef {(args: string[]) => string} GitRun returns stdout; throws on exit != 0 or missing git */

/**
 * @param {string} cwd
 * @returns {GitRun}
 */
export function gitRunner(cwd) {
  return (args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

/**
 * Never throws. Without git, or when `root` is not the top level of its own repository (e.g. an unpacked ZIP inside
 * a foreign one), the commit is unknown and the tree counts as dirty. A failing command counts as dirty, too.
 * @param {GitRun} run
 * @param {string} root real path of the project directory
 * @returns {{ commit: string | null, dirty: boolean }}
 */
export function readGitState(run, root) {
  const unknown = { commit: null, dirty: true };
  try {
    const top = run(['rev-parse', '--show-toplevel']).replace(/\r?\n$/, '');
    if (!top || realpathSync(top) !== root) return unknown;
  } catch {
    return unknown;
  }
  let commit = null;
  try {
    const head = run(['rev-parse', 'HEAD']).trim();
    if (COMMIT.test(head)) commit = head;
  } catch {
    // e.g. no commit yet: stays null
  }
  let dirty = true;
  try {
    // Explicit flag: a user setting status.showUntrackedFiles=no must not hide new files.
    dirty = run(['status', '--porcelain', '--untracked-files=all']).trim() !== '';
  } catch {
    // in doubt: dirty
  }
  return { commit, dirty };
}

/**
 * @param {unknown} value
 * @returns {BuildId} the validated fields in their fixed order
 */
function validate(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('kein JSON-Objekt');
  }
  const keys = Object.keys(value);
  const missing = KEYS.filter((key) => !keys.includes(key));
  if (missing.length > 0) throw new Error(`Feld fehlt: ${missing.join(', ')}`);
  if (keys.length !== KEYS.length) throw new Error('unbekanntes zusätzliches Feld');
  const { commit, version, dirty } = /** @type {Record<string, unknown>} */ (value);
  if (commit !== null && !(typeof commit === 'string' && COMMIT.test(commit))) {
    throw new Error('commit ist weder null noch ein Hash mit 40 Zeichen');
  }
  if (typeof version !== 'string' || !VERSION.test(version)) {
    throw new Error('version ist keine gültige Versionsnummer');
  }
  if (typeof dirty !== 'boolean') throw new Error('dirty ist nicht true oder false');
  return { commit, version, dirty };
}

/**
 * One line, fixed field order, no timestamp: the same input gives the same bytes.
 * @param {BuildId} id
 * @returns {string}
 */
export function formatBuildId(id) {
  return `${JSON.stringify(validate(id))}\n`;
}

/**
 * @param {string} text
 * @returns {BuildId}
 * @throws {Error} with a German reason unless exactly the three valid fields are given
 */
export function parseBuildId(text) {
  if (Buffer.byteLength(text, 'utf8') > MAX_BYTES) {
    throw new Error(`größer als ${MAX_BYTES} Byte`);
  }
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('kein gültiges JSON');
  }
  return validate(value);
}
