#!/usr/bin/env node
// Size budget NFR-05: sum of all delivered files in <dist>, each compressed with gzip level 9.
// Usage: node bundle-size.mjs <dist> <limitBytes>
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const [dist = 'dist', limitArg = '500000'] = process.argv.slice(2);
const limit = Number(limitArg);
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
walk(dist);
const rows = files
  .map((f) => ({ f: relative(dist, f), gz: gzipSync(readFileSync(f), { level: 9 }).length }))
  .sort((a, b) => b.gz - a.gz);
const total = rows.reduce((s, r) => s + r.gz, 0);
for (const r of rows.slice(0, 8)) console.log(`    ${String(r.gz).padStart(8)} B  ${r.f}`);
console.log(`  gesamt (gzip -9): ${total} B von ${limit} B (${Math.round((100 * total) / limit)} %)`);
process.exit(total <= limit ? 0 : 1);
