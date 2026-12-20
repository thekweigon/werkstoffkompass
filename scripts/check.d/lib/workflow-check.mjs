// Stage 28 (US-017/AK-1, AK-5; US-018/AK-7, AK-8, AK-10; ADR-0010 section 5, plan hosting-actions T2).
// Line-based guards for .github/workflows/*.yml, no YAML dependency:
//   W1 every `uses:` is pinned to a full commit SHA (US-017/AK-1)
//   W2 every external `uses:` carries a version comment `# vX.Y.Z` (US-018/AK-10)
//   W3 no `pull_request_target` / `workflow_run` trigger (US-018/AK-8)
//   W4 workflow-level `permissions:` exists and nowhere `write` (US-018/AK-8)
//   W5 `secrets.` only in jobs with `needs: quality-gate`, never on workflow or job `env:` level (US-018/AK-7)
//   W6 no `${{` inside `run:` blocks; pass values through `env:` (US-018/AK-7)
import { isMain } from './is-main.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PINNED = /^[\w.-]+\/[\w.-]+(\/[^@\s]+)?@[0-9a-f]{40}$/;
const DIGEST = /^docker:\/\/\S+@sha256:[0-9a-f]{64}$/;
const VERSION_COMMENT = /#\s*v\d+\.\d+\.\d+(?:[-+][\w.]+)?\s*$/;
const GATE_JOB = 'quality-gate';

const indentOf = (line) => /^\s*/.exec(line)[0].length;
const isBlank = (line) => /^\s*$/.test(line);
const isComment = (line) => /^\s*#/.test(line);
/** Line without a trailing ` # comment` (good enough for the plain scalars used in workflows). */
const stripComment = (line) => line.replace(/(^|\s)#.*$/, '');

/** W6: [line number (1-based), text] of all lines belonging to `run:` values. */
function runLines(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(-\s+)?run:\s*(.*)$/.exec(lines[i]);
    if (!m || isComment(lines[i])) continue;
    const keyIndent = m[1].length + (m[2] ? m[2].length : 0);
    const value = m[3];
    if (/^[|>][+-]?\d*\s*(#.*)?$/.test(value)) {
      for (let j = i + 1; j < lines.length; j++) {
        if (!isBlank(lines[j]) && indentOf(lines[j]) <= keyIndent) break;
        out.push([j + 1, lines[j]]);
      }
    } else {
      out.push([i + 1, stripComment(value)]);
    }
  }
  return out;
}

/** Jobs below the top-level `jobs:` key: name, indent, first and last line index (0-based). */
function parseJobs(lines) {
  const start = lines.findIndex((l) => /^jobs:\s*(#.*)?$/.test(l));
  if (start < 0) return [];
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (!isBlank(lines[i]) && !isComment(lines[i]) && indentOf(lines[i]) === 0) {
      end = i;
      break;
    }
  }
  const jobs = [];
  let jobIndent = -1;
  for (let i = start + 1; i < end; i++) {
    const l = lines[i];
    if (isBlank(l) || isComment(l)) continue;
    if (jobIndent < 0) jobIndent = indentOf(l);
    const m = indentOf(l) === jobIndent && /^\s*([\w-]+):\s*(#.*)?$/.exec(l);
    if (m) jobs.push({ name: m[1], from: i, to: end - 1, indent: jobIndent });
  }
  jobs.forEach((j, k) => {
    if (jobs[k + 1]) j.to = jobs[k + 1].from - 1;
  });
  return jobs;
}

/** Names listed in the job's `needs:` (scalar, flow list or block list). */
function jobNeeds(lines, job) {
  const needs = [];
  for (let i = job.from + 1; i <= job.to; i++) {
    const m = /^(\s*)needs:\s*(.*)$/.exec(lines[i]);
    if (!m || m[1].length !== job.indent + 2) continue;
    const value = stripComment(m[2]).trim();
    if (value) {
      needs.push(...value.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')));
      continue;
    }
    for (let j = i + 1; j <= job.to; j++) {
      if (isBlank(lines[j]) || isComment(lines[j])) continue;
      const item = /^\s*-\s+(\S+)/.exec(lines[j]);
      if (!item) break;
      needs.push(item[1].replace(/^['"]|['"]$/g, ''));
    }
  }
  return needs;
}

/** True if the line sits below an `env:` key that is a direct child of the job (job-level env). */
function onJobEnvLevel(lines, idx, job) {
  let cur = indentOf(lines[idx]);
  for (let i = idx - 1; i > job.from; i--) {
    if (isBlank(lines[i]) || isComment(lines[i])) continue;
    const ind = indentOf(lines[i]);
    if (ind >= cur) continue;
    if (ind === job.indent + 2) return /^\s*env:/.test(lines[i]);
    cur = ind;
  }
  return false;
}

/** Returns one error string `file:line: message` per violation (rules W1 to W6). */
export function checkWorkflowText(file, text) {
  const errors = [];
  const lines = text.split(/\r?\n/);
  const err = (n, msg) => errors.push(`${file}:${n}: ${msg}`);

  // W1, W2
  lines.forEach((line, i) => {
    const m = /^\s*(?:-\s+)?uses:\s*(.*)$/.exec(line);
    if (!m) return;
    const value = m[1].replace(/\s+#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
    if (value.startsWith('./') || DIGEST.test(value)) return;
    if (!PINNED.test(value)) {
      err(i + 1, `"${value}" ist nicht auf einen 40-stelligen Commit-SHA gepinnt`);
    } else if (!VERSION_COMMENT.test(m[1].trim())) {
      err(i + 1, `"${value}" hat keinen Versionskommentar "# vX.Y.Z" (W2)`);
    }
  });

  // W3: trigger names, not expressions like github.event.workflow_run
  lines.forEach((line, i) => {
    if (isComment(line)) return;
    if (/(?<![.\w-])(pull_request_target|workflow_run)(?![\w-])/.test(stripComment(line))) {
      err(i + 1, 'Auslöser "pull_request_target" bzw. "workflow_run" ist nicht erlaubt (W3)');
    }
  });

  // W4
  // (only for texts with a top-level `jobs:`, i.e. real workflows, not snippets)
  if (lines.some((l) => /^jobs:/.test(l)) && !lines.some((l) => /^permissions:/.test(l))) {
    err(1, 'Workflow-Ebene hat kein "permissions:" (W4); erwartet "permissions:" mit "contents: read"');
  }
  lines.forEach((line, i) => {
    if (!isComment(line) && /:\s*["']?write(-all)?["']?\s*$/.test(stripComment(line).trimEnd())) {
      err(i + 1, 'Berechtigung "write" ist nicht erlaubt (W4)');
    }
  });

  // W5
  const jobs = parseJobs(lines);
  lines.forEach((line, i) => {
    if (isComment(line) || !/\bsecrets\./.test(stripComment(line))) return;
    const job = jobs.find((j) => i >= j.from && i <= j.to);
    if (!job) {
      err(i + 1, 'secrets. außerhalb eines Jobs (Workflow-Ebene) ist nicht erlaubt (W5)');
    } else if (!jobNeeds(lines, job).includes(GATE_JOB)) {
      err(i + 1, `secrets. im Job "${job.name}" ohne "needs: ${GATE_JOB}" (W5)`);
    } else if (onJobEnvLevel(lines, i, job)) {
      err(i + 1, `secrets. auf Job-Ebene (env:) im Job "${job.name}"; nur im env: des Schritts erlaubt (W5)`);
    }
  });

  // W6
  for (const [n, content] of runLines(lines)) {
    if (content.includes('${{')) err(n, '"${{" in einem run:-Block ist nicht erlaubt; Wert über env: übergeben (W6)');
  }
  return errors;
}

export function checkWorkflows(dir) {
  let files = [];
  try {
    files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
  } catch {
    return [];
  }
  return files.flatMap((f) => checkWorkflowText(join(dir, f), readFileSync(join(dir, f), 'utf8')));
}

if (isMain(import.meta.url)) {
  const errors = checkWorkflows('.github/workflows');
  errors.forEach((e) => console.error(`  ✖ ${e}`));
  if (errors.length === 0) console.log('  Workflows ohne Befund.');
  process.exit(errors.length ? 1 : 0);
}
