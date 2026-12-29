// Checks of deploy.sh before the upload (stage 29, US-023, ADR-0013). Offline: temporary repositories, local bare
// remotes, Wrangler stand-in. Every aborting case runs with CREATE_PROJECT=true to prove that no Wrangler call at
// all happens. Run: node --test scripts/deploy/deploy-sh.test.mjs
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  calls, failingTargetShim, gitShim, makeBare, makeRepo, pathWithoutGit, runDeploy, writeDist,
} from './test-support.mjs';

const OTHER = '0123456789abcdef0123456789abcdef01234567';
const PRODUCTION = { DEPLOY_BRANCH: 'main' };
const short = (hash) => hash.slice(0, 12);
const uploads = (box) => calls(box).filter((c) => c.startsWith('pages deploy'));

/** Repository with a matching build. */
function built(dist = {}) {
  const box = makeRepo();
  writeDist(box, { commit: box.head(), ...dist });
  return box;
}

/** Repository with a matching build and `main` of "GitHub" equal to HEAD. */
function released() {
  const box = built();
  const github = makeBare(box, 'github', 'HEAD');
  return { box, github, env: { ...PRODUCTION, DEPLOY_MAIN_URL: github } };
}

/** Runs deploy.sh and requires an abort without any Wrangler call, matching all patterns. */
async function assertAborts(box, overrides, ...patterns) {
  const r = await runDeploy(box, { CREATE_PROJECT: 'true', ...overrides });
  assert.notEqual(r.code, 0, `expected an abort:\n${r.stdout}${r.stderr}`);
  assert.deepEqual(calls(box), [], `no Wrangler call:\n${r.stderr}`);
  assert.match(r.stderr, /nichts hochgeladen/);
  for (const pattern of patterns) assert.match(r.stderr, pattern);
  return r;
}

async function assertUploads(box, overrides = {}) {
  const r = await runDeploy(box, overrides);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(uploads(box).length, 1);
  return { ...r, upload: uploads(box)[0] };
}

describe('build id', { concurrency: true }, () => {
  test('US-023/AK-1: build of another commit aborts before Wrangler, names both commits and npm run build', async () => {
    for (const target of [{}, PRODUCTION]) {
      const box = built({ commit: OTHER });
      await assertAborts(
        box,
        target,
        /Build passt nicht zum ausgecheckten Stand/,
        new RegExp(`Build ${short(OTHER)}`),
        new RegExp(`ausgecheckt ${short(box.head())}`),
        /npm run build/,
      );
    }
  });

  test('US-023/AK-1: same version, different commit still aborts', async () => {
    const box = built();
    box.commit('next'); // package version unchanged, dist/ still from the previous commit
    await assertAborts(box, {}, /Build passt nicht zum ausgecheckten Stand/, /Version 0\.3\.0/);
  });

  const invalid = [
    ['missing (build from before the story)', null, /Datei fehlt/],
    ['unparsable', '{"commit":', /kein gültiges JSON/],
    ['incomplete', '{"commit":null,"version":"0.3.0"}', /Feld fehlt: dirty/],
    ['with an extra field', `{"commit":"${OTHER}","version":"0.3.0","dirty":false,"branch":"x"}`, /zusätzliches Feld/],
    ['empty', '', /kein gültiges JSON/],
  ];
  for (const [name, content, reason] of invalid) {
    test(`US-023/AK-2: build id ${name} aborts before Wrangler naming npm run build`, async () => {
      const box = built();
      const file = join(box.dist, 'build-id.json');
      if (content === null) rmSync(file);
      else writeFileSync(file, content);
      await assertAborts(box, {}, /Build-Kennung dist\/build-id\.json fehlt oder ist ungültig/, reason, /npm run build/);
    });
  }
});

describe('upload', { concurrency: true }, () => {
  test('US-023/AK-3: matching build, clean tree uploads with --commit-hash HEAD without GITHUB_SHA', async () => {
    const box = built();
    const r = await assertUploads(box);
    assert.match(r.upload, new RegExp(`--commit-dirty=false --commit-hash ${box.head()}$`));
    assert.equal(r.stderr, '');
  });

  test('US-023/AK-3: names commit, version and target before the first Wrangler call', async () => {
    const preview = built();
    const production = released();
    for (const [box, env, lines] of [
      [preview, {}, ['Ziel: Vorschau (Branch feature/x)', 'Abgleich mit main: entfällt (Vorschau)']],
      [
        production.box,
        production.env,
        ['Ziel: PRODUKTION (Branch main)', `Abgleich: main von GitHub (${production.github}) = ausgecheckter Stand`],
      ],
    ]) {
      writeFileSync(box.bin, '#!/usr/bin/env bash\necho "WRANGLER CALLED $*"\nexit 1\n');
      const r = await runDeploy(box, { ...env, CREATE_PROJECT: 'true' });
      const summary = [`Stand: Commit ${box.head()}, Version 0.3.0`, ...lines].map((l) => `  ${l}\n`).join('');
      assert.ok(r.stdout.startsWith(summary), `summary first:\n${r.stdout}`);
    }
  });
});

describe('modified working copy', { concurrency: true }, () => {
  const cases = [
    ['modified file', (box) => writeFileSync(join(box.repo, 'app.txt'), 'changed\n'), {}, /verändert: 1 Datei\(en\)/],
    ['new file', (box) => writeFileSync(join(box.repo, 'new.txt'), 'new\n'), {}, /verändert: 1 Datei\(en\)/],
    [
      'new file although the user hides untracked files',
      (box) => {
        box.git('config', 'status.showUntrackedFiles', 'no');
        writeFileSync(join(box.repo, 'new.txt'), 'new\n');
        writeFileSync(join(box.repo, 'app.txt'), 'changed\n');
      },
      {},
      /verändert: 2 Datei\(en\)/,
    ],
    ['dirty at build time, clean now', () => {}, { dirty: true }, /Build aus veränderter Arbeitskopie gebaut/],
  ];
  for (const [name, change, dist, message] of cases) {
    test(`US-023/AK-4: ${name}: production aborts`, async () => {
      const { box, env } = released();
      writeDist(box, { commit: box.head(), ...dist });
      change(box);
      await assertAborts(box, env, message, /Produktions-Auslieferung abgebrochen/);
    });
    test(`US-023/AK-4: ${name}: preview warns and uploads as dirty`, async () => {
      const box = built(dist);
      change(box);
      const r = await assertUploads(box);
      assert.match(r.stderr, /⚠/);
      assert.match(r.stderr, message);
      assert.match(r.stderr, /Vorschau wird trotzdem ausgeliefert/);
      assert.match(r.upload, /--commit-dirty=true/);
    });
  }
});

describe('count of changed files', { concurrency: true }, () => {
  test('US-023/AK-4: every file of a new folder is counted', async () => {
    const box = built();
    mkdirSync(join(box.repo, 'folder'));
    for (const name of ['a', 'b', 'c']) writeFileSync(join(box.repo, 'folder', name), `${name}\n`);
    const r = await assertUploads(box);
    assert.match(r.stderr, /verändert: 3 Datei\(en\)/);
  });
});

describe('failing target check', { concurrency: true }, () => {
  for (const status of [2, 137]) {
    test(`US-023/AK-11: is-production exiting ${status} aborts, never counts as preview`, async () => {
      const { box, env } = released();
      // modified tree: treating the failure as "preview" would upload it
      writeFileSync(join(box.repo, 'app.txt'), 'changed\n');
      for (const branch of ['main', 'feature/x']) {
        rmSync(join(box.dir, 'node-shim'), { recursive: true, force: true });
        const PATH = failingTargetShim(box, status);
        const r = await assertAborts(box, { ...env, DEPLOY_BRANCH: branch, PATH });
        assert.equal(r.stderr, `  ✖ Ziel nicht ermittelbar (Exit ${status}) – nichts hochgeladen\n`);
      }
    });
  }

  test('US-023/AK-11: branch main answered as "not production" aborts instead of uploading', async () => {
    const { box, env } = released();
    // modified tree: treating it as "preview" would upload it with --branch main
    writeFileSync(join(box.repo, 'app.txt'), 'changed\n');
    const r = await assertAborts(box, { ...env, PATH: failingTargetShim(box, 1) });
    assert.equal(r.stderr, '  ✖ Ziel widersprüchlich (Branch main, aber nicht Produktion) – nichts hochgeladen\n');
  });
});

describe('GitHub Actions', { concurrency: true }, () => {
  const actions = (box, sha) => ({
    ...PRODUCTION,
    GITHUB_ACTIONS: 'true',
    GITHUB_SHA: sha,
    GITHUB_OUTPUT: box.output,
  });

  test('US-023/AK-5: a matching build uploads without DEPLOY_MAIN_URL and without ls-remote', async () => {
    const box = built();
    const shim = gitShim(box);
    const r = await assertUploads(box, { ...actions(box, box.head()), PATH: shim.PATH });
    assert.match(r.stdout, /Abgleich mit main: entfällt \(GitHub Actions\)/);
    assert.match(r.upload, new RegExp(`--commit-dirty=false --commit-hash ${box.head()}$`));
    assert.ok(shim.calls().length > 0);
    assert.ok(!shim.calls().some((c) => c.startsWith('ls-remote')));
  });

  test('US-023/AK-5: GITHUB_SHA other than HEAD (or unset) aborts', async () => {
    for (const sha of [OTHER, undefined]) {
      const box = built();
      await assertAborts(box, actions(box, sha), /GITHUB_SHA \(.+\) ist nicht der ausgecheckte Stand/);
    }
  });
});

describe('without Git', { concurrency: true }, () => {
  const noRepository = /Kein Git-Repository/;

  test('US-023/AK-8: deploy.sh in a directory without .git aborts naming the missing repository', async () => {
    const box = built();
    rmSync(join(box.repo, '.git'), { recursive: true });
    await assertAborts(box, {}, noRepository);
  });

  test('US-023/AK-8: an unpacked copy inside a foreign repository aborts', async () => {
    const box = built();
    const nested = join(box.repo, 'unzipped');
    cpSync(join(box.repo, 'scripts'), join(nested, 'scripts'), { recursive: true });
    cpSync(box.dist, join(nested, 'dist'), { recursive: true });
    await assertAborts({ ...box, repo: nested }, {}, noRepository);
  });

  test('US-023/AK-8: without git on PATH aborts', async () => {
    const box = built();
    await assertAborts(box, { PATH: pathWithoutGit(box) }, /git ist nicht installiert/);
  });

  test('US-023/AK-8: build id with commit null in a repository aborts', async () => {
    const box = built({ commit: null, dirty: true });
    await assertAborts(box, {}, /Build wurde ohne Git gebaut/, /npm run build/);
  });
});

describe('failing git commands', { concurrency: true }, () => {
  const failures = [
    ['rev-parse --show-toplevel exits 128', '"rev-parse --show-toplevel") exit 128 ;;', /Kein Git-Repository/],
    ['rev-parse HEAD exits 128', '"rev-parse HEAD") exit 128 ;;', /Commit nicht lesbar \(git Exit 128\)/],
    ['rev-parse HEAD prints nothing', '"rev-parse HEAD") exit 0 ;;', /Commit nicht lesbar/],
    ['rev-parse HEAD prints a hash but fails', 'HEADFAILS', /Commit nicht lesbar/],
    ['status exits 128', '"status "*) exit 128 ;;', /Arbeitskopie nicht prüfbar \(git status Exit 128\)/],
    ['ls-remote exits 128', '"ls-remote "*) exit 128 ;;', /konnte nicht geholt werden .*git Exit 128/],
    ['ls-remote prints no hash', '"ls-remote "*) echo "nonsense refs/heads/main"; exit 0 ;;', /konnte nicht geholt/],
    ['ls-remote prints nothing', '"ls-remote "*) exit 0 ;;', /konnte nicht geholt/],
    ['ls-remote prints HEAD but fails', 'LSFAILS', /konnte nicht geholt/],
  ];
  for (const [name, branch, message] of failures) {
    test(`US-023/AK-11: a failing git command never counts as passed (${name})`, async () => {
      const { box, env } = released();
      const cases = branch
        .replace('HEADFAILS', `"rev-parse HEAD") echo ${box.head()}; exit 1 ;;`)
        .replace('LSFAILS', `"ls-remote "*) printf '%s\\trefs/heads/main\\n' ${box.head()}; exit 1 ;;`);
      await assertAborts(box, { ...env, PATH: gitShim(box, cases).PATH }, message);
    });
  }
});

describe('production only from main of GitHub', { concurrency: true }, () => {
  const notMain = (box, remote) =>
    new RegExp(`Ausgecheckter Stand ${short(box.head())} ist nicht main von GitHub \\(${short(remote)}\\)`);
  const unreachable = /main von GitHub konnte nicht geholt werden/;

  test('US-023/AK-13: production uploads when HEAD equals main from DEPLOY_MAIN_URL', async () => {
    const { box, env } = released();
    const r = await assertUploads(box, env);
    assert.match(r.upload, new RegExp(`--branch main --commit-dirty=false --commit-hash ${box.head()}$`));
  });

  test('US-023/AK-13: HEAD older than main of GitHub aborts', async () => {
    const { box, env, github } = released();
    const old = box.head();
    const newer = box.commit('newer');
    box.git('push', '--quiet', github, 'HEAD:refs/heads/main');
    box.git('reset', '--quiet', '--hard', old);
    await assertAborts(box, env, notMain(box, newer));
  });

  test('US-023/AK-13: HEAD newer than main of GitHub aborts', async () => {
    const { box, env } = released();
    const remote = box.head();
    writeDist(box, { commit: box.commit('local') });
    await assertAborts(box, env, notMain(box, remote));
  });

  test('US-023/AK-13: a diverged HEAD aborts', async () => {
    const { box, env, github } = released();
    const base = box.head();
    const remote = box.commit('theirs');
    box.git('push', '--quiet', github, 'HEAD:refs/heads/main');
    box.git('reset', '--quiet', '--hard', base);
    writeDist(box, { commit: box.commit('ours') });
    await assertAborts(box, env, notMain(box, remote));
  });

  test('US-023/AK-13: a stale origin mirror does not count, HEAD equal to the mirror aborts', async () => {
    const { box, env, github } = released();
    const old = box.head();
    box.git('remote', 'add', 'origin', makeBare(box, 'mirror', 'HEAD'));
    box.git('fetch', '--quiet', 'origin');
    const newer = box.commit('newer');
    box.git('push', '--quiet', github, 'HEAD:refs/heads/main');
    box.git('reset', '--quiet', '--hard', old);
    await assertAborts(box, env, notMain(box, newer));
  });

  test('US-023/AK-13: HEAD equal to GitHub uploads although the origin mirror is behind', async () => {
    const { box, env, github } = released();
    box.git('remote', 'add', 'origin', makeBare(box, 'mirror', 'HEAD'));
    writeDist(box, { commit: box.commit('newer') });
    box.git('push', '--quiet', github, 'HEAD:refs/heads/main');
    await assertUploads(box, env);
  });

  test('US-023/AK-13: a missing source aborts', async () => {
    const { box, env } = released();
    await assertAborts(box, { ...env, DEPLOY_MAIN_URL: join(box.dir, 'absent.git') }, unreachable);
  });

  test('US-023/AK-13: a source without main aborts', async () => {
    const { box, env } = released();
    await assertAborts(box, { ...env, DEPLOY_MAIN_URL: makeBare(box, 'empty') }, unreachable, /git Exit 2/);
  });

  test('US-023/AK-13: an earlier fetched main never stands in for an unreachable source', async () => {
    const { box, env, github } = released();
    box.git('remote', 'add', 'origin', github);
    box.git('fetch', '--quiet', 'origin');
    assert.equal(box.git('rev-parse', 'refs/remotes/origin/main'), box.head());
    rmSync(github, { recursive: true });
    await assertAborts(box, env, unreachable);
  });

  test('US-023/AK-13: credentials in an https DEPLOY_MAIN_URL are never printed', async () => {
    const { box, env } = released();
    const url = 'https://user:s3cr3t-pa55@example.invalid/x.git';
    const r = await assertAborts(box, { ...env, DEPLOY_MAIN_URL: url }, unreachable);
    assert.ok(!`${r.stdout}${r.stderr}`.includes('s3cr3t-pa55'), r.stderr);
    assert.match(r.stderr, /https:\/\/\*\*\*@example\.invalid\/x\.git/);
  });

  test('US-023/AK-13: without DEPLOY_MAIN_URL production aborts', async () => {
    for (const value of [undefined, '']) {
      const box = built();
      await assertAborts(box, { ...PRODUCTION, DEPLOY_MAIN_URL: value }, /DEPLOY_MAIN_URL ist nicht gesetzt/);
    }
  });

  test('US-023/AK-13: a preview needs no setting and never asks a remote', async () => {
    const box = built();
    const shim = gitShim(box);
    await assertUploads(box, { PATH: shim.PATH });
    assert.ok(!shim.calls().some((c) => c.startsWith('ls-remote')));
  });
});

describe('acceptance: no way around the checks', { concurrency: true }, () => {
  test('US-023/AK-1: deploy.sh never builds, a stale build stays untouched', async () => {
    const box = built({ commit: OTHER });
    const binDir = join(box.dir, 'build-tools');
    const log = join(box.dir, 'build.log');
    mkdirSync(binDir);
    for (const tool of ['npm', 'npx', 'vite']) {
      writeFileSync(join(binDir, tool), `#!/usr/bin/env bash\necho "${tool} $*" >>"${log}"\n`);
      chmodSync(join(binDir, tool), 0o755);
    }
    const before = readFileSync(join(box.dist, 'build-id.json'), 'utf8');
    await assertAborts(box, { PATH: `${binDir}:${box.env.PATH}` }, /Build passt nicht/);
    assert.ok(!existsSync(log), 'no build tool was called');
    assert.equal(readFileSync(join(box.dist, 'build-id.json'), 'utf8'), before);
  });

  test('US-023/AK-5: in GitHub Actions a stale or modified build still aborts', async () => {
    for (const [dist, message] of [
      [{ commit: OTHER }, /Build passt nicht zum ausgecheckten Stand/],
      [{ dirty: true }, /Build aus veränderter Arbeitskopie gebaut – Produktions-Auslieferung abgebrochen/],
    ]) {
      const box = built(dist);
      await assertAborts(box, { ...PRODUCTION, GITHUB_ACTIONS: 'true', GITHUB_SHA: box.head() }, message);
    }
  });

  test('US-023/AK-4: a modified tree and a modified build are both named', async () => {
    const { box, env } = released();
    writeDist(box, { commit: box.head(), dirty: true });
    writeFileSync(join(box.repo, 'app.txt'), 'changed\n');
    await assertAborts(box, env, /verändert: 1 Datei\(en\)[^\n]*; Build aus veränderter Arbeitskopie gebaut/);
  });
});
