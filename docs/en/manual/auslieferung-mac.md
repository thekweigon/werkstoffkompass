# How do I deliver the app from the Mac?

> English version of [`docs/manual/auslieferung-mac.md`](../../manual/auslieferung-mac.md). The German file is the source.

> **Project closure (2026-12-29):** Nothing is delivered any more; production stays frozen on release 0.3.0. This guide is kept as documentation of the final state.

For the product owner. This manual applies as long as GitHub Actions are paused, and as an emergency route if delivery via Actions does not work. The messages printed by the script are in German; they are quoted here as they appear.

**Prerequisites:** The release has been merged into `main` (Approval 2). Git, Node.js 22 and a clone of the project are on the Mac, and your SSH key is registered with GitHub. You have the Cloudflare key and the account ID at hand (see step 6).

**How to proceed:** Open the “Terminal” program (default shell zsh). Carry out all steps one after the other in the same window. In the commands, replace everything in angle brackets, for example `<owner>`, including the brackets, with your value. If a result differs from “Expected”, do not continue.

## 1. Choose the right clone and check its origin
If there are several clones on the Mac, list them like this (takes a while; if a clone is deeper down, increase the number):

```sh
find ~ -maxdepth 4 -type d -name .git 2>/dev/null
```

macOS may ask whether “Terminal” may access folders such as Documents, Desktop or Photos. Both declining and allowing are fine; if your clone is in one of these folders, allow the access.

Change into the project folder (the path without `/.git`) and check origin and state:

```sh
cd <Pfad-zum-Klon>
git remote -v
ls scripts/deploy/deploy.sh
git status --porcelain
```

(`<Pfad-zum-Klon>` = path to the clone.)

**Expected:** `git remote -v` shows the address of the project, either on GitHub or of your local mirror. `ls` shows `scripts/deploy/deploy.sh`. `git status --porcelain` shows nothing. If the file is still missing, first get the new state (step 2) and check again.

The local mirror arrives with a delay (about 20 to 40 minutes via GitHub → server → Mac). So do not rely on what `origin` delivers: step 2 fetches directly from GitHub.

If `git status --porcelain` shows files, put them aside with `git stash push --include-untracked` (you get them back later with `git stash pop`).

## 2. Fetch main via SSH directly from GitHub

### One-time setup
`deploy.sh` needs to know where `main` is on GitHub. This setting is called `DEPLOY_MAIN_URL`. Enter **only the SSH address on GitHub**, no mirror and no local path. You find it on GitHub on the project page under “Code” › “SSH”.

Run the command **only once**, with your address in place of the placeholder:

```sh
echo "export DEPLOY_MAIN_URL='git@github.com:<owner>/<repo>.git'" >> ~/.zshrc
source ~/.zshrc
```

Made a typo? Open the file with `nano ~/.zshrc`, correct the line, save (Ctrl+O, Enter, Ctrl+X) and run `source ~/.zshrc` again.

### Every time

```sh
echo "$DEPLOY_MAIN_URL"
git switch main
git pull --ff-only "$DEPLOY_MAIN_URL" main
```

**Expected:** The first line shows your SSH address on GitHub. `git pull` ends without an error, with the new changes or with “Already up to date.”. On the very first access, SSH asks whether you trust GitHub, and possibly for the passphrase of your key.

Typical errors:
- “Permission denied (publickey)”: Your SSH key is not registered with GitHub or not loaded.
- “Not possible to fast-forward”: Your local `main` contains changes of its own. Get a fresh clone and start again there: `cd ~`, then `git clone "$DEPLOY_MAIN_URL" auslieferung-neu` and `cd auslieferung-neu`.

## 3. Compare the commit with the release tag
Replace `<version>` with the number of the release, for example `0.3.0`:

```sh
git fetch "$DEPLOY_MAIN_URL" tag v<version>
git rev-parse HEAD
git rev-parse "v<version>^{commit}"
```

**Expected:** Both `git rev-parse` lines show the same 40 characters. Note the first 7.

If the tag does not exist yet (“couldn't find remote ref”), this is no obstacle: a tag is not mandatory. In step 7, `deploy.sh` itself checks whether your state is exactly `main` on GitHub. If the lines show different values, `main` has moved on since the release; ask the supervisor before delivering.

## 4. Install the dependencies (npm ci)

```sh
node --version
npm ci
npm ci --prefix scripts/deploy
```

**Expected:** `node --version` starts with `v22`. Both `npm ci` end with “added … packages” without “ERR!”. Warnings (“warn”) are uncritical.

## 5. Build (npm run build)

```sh
npm run build
cat dist/build-id.json
```

**Expected:** The build ends without an error. `cat` shows one line of the form `{"commit":"<40 Zeichen>","version":"<version>","dirty":false}` (`<40 Zeichen>` = 40 characters). `commit` is the same as `git rev-parse HEAD` from step 3, `dirty` is `false`.

Always build anew, even if a folder `dist/` already exists. `deploy.sh` does not build itself.

## 6. Set the Cloudflare variables
You need two values:
- **Key (API token):** from your password store. If you no longer have it, create a new one at Cloudflare under “My Profile” › “API Tokens” with the permission “Account › Cloudflare Pages › Edit” (menu names not checked against your account).
- **Account ID:** in the Cloudflare dashboard, in the “Workers & Pages” overview (also not checked).

Never type the values directly into a command line, otherwise they end up in the history. The following commands ask for them without showing them. **Copy and run each block on its own**, otherwise the next line is read as the value.

```sh
read -rs "CLOUDFLARE_API_TOKEN?Schlüssel: "
```

Paste the key (nothing appears) and press Enter. (The prompt “Schlüssel” means “key”.)

```sh
read -rs "CLOUDFLARE_ACCOUNT_ID?Account-ID: "
```

Paste the account ID and press Enter. Then:

```sh
export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
[ -n "$CLOUDFLARE_API_TOKEN" ] && [ -n "$CLOUDFLARE_ACCOUNT_ID" ] && echo "beide gesetzt"
fc -l -8
```

**Expected:** “beide gesetzt” (both set). The last commands in the history contain neither the key nor the account ID.

## 7. Deliver (deploy.sh)
This command delivers to **production**:

```sh
DEPLOY_BRANCH=main scripts/deploy/deploy.sh
```

**Expected:** Before uploading, the script states:

```text
Stand: Commit <40 Zeichen>, Version <version>
Ziel: PRODUKTION (Branch main)
Abgleich: main von GitHub (<deine Adresse>) = ausgecheckter Stand
```

(Meaning: state; target: PRODUCTION; comparison: `main` from GitHub (your address) = checked-out state.)

At the end it says `Ausgeliefert: https://<kennung>.<projekt>.pages.dev` (delivered). Check that the commit and the address are correct.

If the script aborts, there is usually a message with `✖`. If it ends with “nichts hochgeladen” (nothing uploaded), nothing was uploaded. The remedy is under “If deploy.sh aborts”.

**Only a preview?** Replace `main` with the name of your branch: `DEPLOY_BRANCH=<branch> scripts/deploy/deploy.sh`. Instead of steps 2 and 3, first get the state of the branch with `git fetch "$DEPLOY_MAIN_URL" <branch>` and `git switch --detach FETCH_HEAD`, then follow steps 4 to 6 (building anew is mandatory). The script states “Ziel: Vorschau (Branch …)” (target: preview) and “Abgleich mit main: entfällt (Vorschau)” (comparison with main: not applicable).

## 8. Check the result
1. **Uploaded files:** The output of step 7 contains a line “Uploaded …” or “Success! Uploaded … files”. The number is greater than 0. 0 is only correct if exactly this build has been uploaded before.
2. **Address:** Open `https://<projekt>.pages.dev` in the browser and sign in at the access check. The address of your project is in [Hosting on Cloudflare Pages](hosting-cloudflare.md) under “Live status”.
3. **State:** Then open in the same browser:

```text
https://<projekt>.pages.dev/build-id.json
```

4. **Update notice on the iPhone:** Open the app from the Home Screen. If files of the app have changed, “Neue Version verfügbar” (New version available) appears; tap “Jetzt neu laden” (Reload now). If the notice does not appear immediately, switch briefly to another app after about a minute and back.

**Expected:** The app loads. Under `build-id.json` one line of JSON appears in which `commit` is the hash from step 3 (for a preview, the one from step 5) and `dirty` has the value `false`. If the app appears instead of the JSON, open the address in a private window (you sign in again there). Or first tap “Jetzt neu laden” in the app and then open the address once more. The update notice only exists if app files have changed. If, for example, only documents have changed, it is correct that no notice appears.

Afterwards remove the variables (see below).

## If deploy.sh aborts
If the message ends with “nichts hochgeladen” (nothing uploaded), nothing was uploaded. For all other cases the tables say what to do. There is no way to skip a check.

| No. | Message | Remedy |
|---|---|---|
| M1 | “Build passt nicht zum ausgecheckten Stand” (build does not match the checked-out state) | `npm run build` (step 5), then deliver again. |
| M2 | “Build-Kennung `dist/build-id.json` fehlt oder ist ungültig” (build ID missing or invalid) | `npm run build`, then deliver again. |
| M3 | “Kein Git-Repository” (not a Git repository) or “git ist nicht installiert” (git is not installed) | Deliver from a clone (step 1), not from an unpacked ZIP. |
| M3b | “Ausgecheckter Commit nicht lesbar” (checked-out commit not readable) | Check the clone (`git status`); if that does not help, get a fresh clone (step 2, typical errors). |
| M3c | “Build wurde ohne Git gebaut” (build was made without Git) | In the clone `npm run build`, then deliver again. |
| M3d | “Arbeitskopie nicht prüfbar (git status Exit n) – nichts hochgeladen” (working copy cannot be checked) | Run `git status` by hand and read the error message; if that does not help, get a fresh clone as for M3b (step 2, typical errors). |
| M4 | “Arbeitskopie verändert” (working copy changed) and/or “Build aus veränderter Arbeitskopie gebaut” (build made from a changed working copy) | Look at `git status`, put changes aside (step 1), build anew. For a preview this is only a warning. |
| M5 | “`DEPLOY_MAIN_URL` ist nicht gesetzt” (is not set) | One-time setup in step 2, then `source ~/.zshrc`. |
| M6 | “`main` von GitHub konnte nicht geholt werden” (could not be fetched from GitHub) | Check network and SSH access, check the address with `echo "$DEPLOY_MAIN_URL"`, deliver again. |
| M7 | “Ausgecheckter Stand … ist nicht `main` von GitHub” (checked-out state is not `main` from GitHub) | Repeat step 2, then steps 4, 5 and 7. |
| M8 | “`GITHUB_SHA` … ist nicht der ausgecheckte Stand” (is not the checked-out state) | Belongs to GitHub Actions and should not appear on the Mac; report it to the supervisor. |

Further messages:

| Message | Remedy |
|---|---|
| “Umgebungsvariable … fehlt oder ist leer” (environment variable missing or empty) | Repeat step 6 in the same window; `DEPLOY_BRANCH=main` is in front of the command in step 7. |
| “Wrangler fehlt” (Wrangler is missing) | `npm ci --prefix scripts/deploy` (step 4). |
| “dist/index.html fehlt” (is missing) | `npm run build` (step 5). |
| “Subdomain des Projekts … erwartet …” (subdomain of the project … expected …) | Check key and account ID (step 6); if the message remains, pass it on to the supervisor. |
| “Ziel nicht ermittelbar (Exit n) – nichts hochgeladen” (target cannot be determined) | Something is wrong with Node.js or the script. Do not continue and report it to the supervisor. |
| “Ziel widersprüchlich (Branch main, aber nicht Produktion) – nichts hochgeladen” (contradictory target) | Something is wrong with Node.js or the script. Do not continue and report it to the supervisor. |
| “Projektliste nicht lesbar (Wrangler Exit n)” (project list not readable) | Check key and account ID (step 6). |
| “Keine pages.dev-Adresse in der Wrangler-Ausgabe gefunden” (no pages.dev address found in the Wrangler output; appears before the message in the next row) | As in the next row: the upload may have taken place. Check “Deployments” in the dashboard and report to the supervisor. |
| “Adresse der Auslieferung nicht aus der Wrangler-Ausgabe lesbar” (address of the delivery not readable from the Wrangler output) | The upload may nevertheless have taken place. Look in the Cloudflare dashboard under “Workers & Pages” › your project › “Deployments” and report to the supervisor. |
| Error message from Wrangler after a line with “Uploading” (also without `✖`) | As in the two rows above: the upload may have taken place. Check “Deployments” in the dashboard and report to the supervisor. |

## Remove the variables again

```sh
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
```

**Expected:** No output. Alternatively, close the terminal window. `DEPLOY_MAIN_URL` stays in `~/.zshrc`; it is not a secret.
