// Pure helpers for scripts/deploy/deploy.sh (US-018, ADR-0010). No network, no side effects.
// CLI (used by deploy.sh):
//   node deploy-lib.mjs parse-deploy            < wrangler deploy output  -> "url=…" and "alias_url=…" lines
//   node deploy-lib.mjs subdomain <project>     < wrangler project list   -> subdomain, exit 1 if not found
//   node deploy-lib.mjs is-production <branch>  -> exit 0 for production, 1 otherwise
//   node deploy-lib.mjs build-id <file>         -> "commit=…" (empty if unknown), "version=…", "dirty=…" lines,
//                                                  exit 1 with the reason on stderr if missing or invalid (US-023)
import { isMain } from '../check.d/lib/is-main.mjs';
import { readFileSync } from 'node:fs';
import { parseBuildId } from './build-id.mjs';

const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;
const PAGES_URL = /https:\/\/[a-z0-9][a-z0-9.-]*\.pages\.dev\b[^\s"'<>)]*/gi;
const PRODUCTION_BRANCH = 'main';

const stripAnsi = (text) => String(text).replace(ANSI, '');

/** Production is the delivery of branch `main` only (US-018/AK-3). */
export function isProduction(branch) {
  return branch === PRODUCTION_BRANCH;
}

/**
 * Reads the deployment address from Wrangler output (never computed, US-018/AK-4).
 * The line mentioning "alias" carries the branch alias; the first other pages.dev address is the deployment URL.
 * Throws if no address is found.
 */
export function parseDeployOutput(text) {
  let url = null;
  let aliasUrl = null;
  for (const line of stripAnsi(text).split(/\r?\n/)) {
    const found = line.match(PAGES_URL);
    if (!found) continue;
    const address = found[0].replace(/[.,;]+$/, '');
    if (/alias/i.test(line)) {
      aliasUrl ??= address;
    } else {
      url ??= address;
    }
  }
  if (!url) throw new Error('Keine pages.dev-Adresse in der Wrangler-Ausgabe gefunden');
  return { url, aliasUrl };
}

/**
 * Reads the `*.pages.dev` subdomain of `project` from the table printed by `wrangler pages project list`.
 * Returns null if the project is not listed or has no pages.dev domain (US-018/AK-12).
 */
export function parseProjectSubdomain(listOutput, project) {
  for (const line of stripAnsi(listOutput).split(/\r?\n/)) {
    if (!/[│|]/.test(line)) continue;
    const cells = line
      .split(/[│|]/)
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
    if (cells[0] !== project) continue;
    const domains = cells.slice(1).join(',').split(/[,\s]+/);
    const hit = domains.find((d) => /^[a-z0-9][a-z0-9.-]*\.pages\.dev$/i.test(d));
    return hit ? hit.toLowerCase() : null;
  }
  return null;
}

/** Reads and validates the build id; throws Error with a German reason (ADR-0013). */
export function readBuildId(file) {
  let text;
  try {
    text = readFileSync(file ?? '', 'utf8');
  } catch (e) {
    throw new Error(e.code === 'ENOENT' ? 'Datei fehlt' : 'Datei nicht lesbar');
  }
  return parseBuildId(text);
}

function main(argv) {
  const [command, arg] = argv;
  switch (command) {
    case 'parse-deploy': {
      const { url, aliasUrl } = parseDeployOutput(readFileSync(0, 'utf8'));
      console.log(`url=${url}`);
      console.log(`alias_url=${aliasUrl ?? ''}`);
      return 0;
    }
    case 'subdomain': {
      const sub = parseProjectSubdomain(readFileSync(0, 'utf8'), arg ?? '');
      if (!sub) return 1;
      console.log(sub);
      return 0;
    }
    case 'is-production':
      return isProduction(arg) ? 0 : 1;
    case 'build-id': {
      let id;
      try {
        id = readBuildId(arg);
      } catch (e) {
        console.error(e.message); // plain reason: deploy.sh embeds it in its own message
        return 1;
      }
      console.log(`commit=${id.commit ?? ''}`);
      console.log(`version=${id.version}`);
      console.log(`dirty=${id.dirty}`);
      return 0;
    }
    default:
      console.error('Aufruf: deploy-lib.mjs parse-deploy | subdomain <project> | is-production <branch> | build-id <file>');
      return 2;
  }
}

if (isMain(import.meta.url)) {
  try {
    process.exit(main(process.argv.slice(2)));
  } catch (e) {
    console.error(`  ✖ ${e.message}`);
    process.exit(1);
  }
}
