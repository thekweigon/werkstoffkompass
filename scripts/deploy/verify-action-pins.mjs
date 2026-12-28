#!/usr/bin/env node
// Online check of the action pins (US-018/AK-10, ADR-0010 section 5). NOT part of scripts/check.sh (needs network).
// For every `uses: owner/repo[/path]@<sha> # vX.Y.Z` in .github/workflows it asks the ORIGINAL repository
//   git ls-remote https://github.com/owner/repo 'refs/tags/vX.Y.Z' 'refs/tags/vX.Y.Z^{}'
// and checks that <sha> is the commit of that tag (peeled `^{}` line for annotated tags).
// Usage: node scripts/deploy/verify-action-pins.mjs [workflow-file-or-dir ...]   (default: .github/workflows)
// Exit codes: 0 all pins match, 1 mismatch or unusable pin, 2 ls-remote failed (e.g. no network).
import { isMain } from '../check.d/lib/is-main.mjs';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const USES = /^\s*(?:-\s+)?uses:\s*(.*)$/;
const PIN = /^([\w.-]+)\/([\w.-]+)(?:\/[^@\s]+)?@([0-9a-f]{40})$/;
const VERSION = /^#\s*(v\d+\.\d+\.\d+(?:[-+][\w.]+)?)\s*$/;

/**
 * Extracts the external pins of a workflow text. Local and docker references are skipped.
 * Returns { pins: [{file, line, owner, repo, sha, tag}], problems: ['file:line: message'] }.
 */
export function parsePins(file, text) {
  const pins = [];
  const problems = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const m = USES.exec(raw);
    if (!m) return;
    const [valuePart, ...rest] = m[1].split(/\s+(?=#)/);
    const value = valuePart.trim().replace(/^(['"])(.*)\1$/, '$2');
    if (value.startsWith('./') || value.startsWith('docker://')) return;
    const p = PIN.exec(value);
    if (!p) {
      problems.push(`${file}:${i + 1}: "${value}" ist nicht auf einen 40-stelligen Commit-SHA gepinnt`);
      return;
    }
    const v = VERSION.exec(rest.join(' ').trim());
    if (!v) {
      problems.push(`${file}:${i + 1}: "${value}" hat keinen Versionskommentar "# vX.Y.Z"`);
      return;
    }
    pins.push({ file, line: i + 1, owner: p[1], repo: p[2], sha: p[3], tag: v[1] });
  });
  return { pins, problems };
}

/**
 * Evaluates the output of `git ls-remote <url> refs/tags/<tag> refs/tags/<tag>^{}`.
 * Returns the commit of the tag (peeled line wins for annotated tags) or null if the tag does not exist.
 */
export function tagCommit(lsRemoteOutput, tag) {
  let plain = null;
  let peeled = null;
  for (const line of lsRemoteOutput.split(/\r?\n/)) {
    const m = /^([0-9a-f]{40})\s+(\S+)$/.exec(line.trim());
    if (!m) continue;
    if (m[2] === `refs/tags/${tag}`) plain = m[1];
    else if (m[2] === `refs/tags/${tag}^{}`) peeled = m[1];
  }
  return peeled ?? plain;
}

/** Compares one pin with the ls-remote output; returns an error string or null. */
export function evaluatePin(pin, lsRemoteOutput) {
  const where = `${pin.file}:${pin.line}: ${pin.owner}/${pin.repo}@${pin.sha.slice(0, 7)} # ${pin.tag}`;
  const commit = tagCommit(lsRemoteOutput, pin.tag);
  if (!commit) return `${where}: Tag ${pin.tag} existiert im Original-Repository nicht`;
  if (commit !== pin.sha) return `${where}: SHA stimmt nicht; Tag ${pin.tag} zeigt auf ${commit}, gepinnt ist ${pin.sha}`;
  return null;
}

/** Real lookup against the original repository. Throws if git fails (network). */
export function lsRemote(owner, repo, tag) {
  return execFileSync(
    'git',
    ['ls-remote', `https://github.com/${owner}/${repo}`, `refs/tags/${tag}`, `refs/tags/${tag}^{}`],
    { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] },
  );
}

function workflowFiles(arg) {
  if (statSync(arg).isDirectory()) {
    return readdirSync(arg).filter((f) => /\.ya?ml$/.test(f)).map((f) => join(arg, f));
  }
  return [arg];
}

/** Verifies all pins; `lookup(owner, repo, tag)` returns the ls-remote output. Result: { errors, networkErrors, checked }. */
export function verify(files, lookup = lsRemote) {
  const errors = [];
  const networkErrors = [];
  const cache = new Map();
  let checked = 0;
  for (const file of files) {
    const { pins, problems } = parsePins(file, readFileSync(file, 'utf8'));
    errors.push(...problems);
    for (const pin of pins) {
      const key = `${pin.owner}/${pin.repo}#${pin.tag}`;
      if (!cache.has(key)) {
        try {
          cache.set(key, { out: lookup(pin.owner, pin.repo, pin.tag) });
        } catch (e) {
          cache.set(key, { fail: String(e.stderr || e.message).trim().split('\n')[0] });
        }
      }
      const hit = cache.get(key);
      if (hit.fail !== undefined) {
        networkErrors.push(`${pin.file}:${pin.line}: git ls-remote für ${pin.owner}/${pin.repo} fehlgeschlagen: ${hit.fail}`);
        continue;
      }
      checked++;
      const e = evaluatePin(pin, hit.out);
      if (e) errors.push(e);
      else console.log(`  ✔ ${pin.file}:${pin.line}: ${pin.owner}/${pin.repo}@${pin.sha.slice(0, 7)} = Tag ${pin.tag}`);
    }
  }
  return { errors, networkErrors, checked };
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const files = (args.length ? args : ['.github/workflows']).flatMap(workflowFiles);
  const { errors, networkErrors, checked } = verify(files);
  errors.forEach((e) => console.error(`  ✖ ${e}`));
  networkErrors.forEach((e) => console.error(`  ✖ ${e}`));
  console.log(`${checked} Pin(s) geprüft, ${errors.length} Abweichung(en), ${networkErrors.length} Netzfehler.`);
  process.exit(errors.length ? 1 : networkErrors.length ? 2 : 0);
}
