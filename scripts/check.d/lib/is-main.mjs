// Main-module detection for CLI scripts (US-019). Compares real paths: on macOS os.tmpdir() and many checkouts sit
// behind symlinks (/var -> /private/var), where process.argv[1] keeps the link path but import.meta.url is resolved.
// A plain string comparison would then silently skip the CLI and exit 0 (false green).
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function isMain(metaUrl) {
  const arg = process.argv[1];
  if (!arg) return false;
  try {
    return realpathSync(arg) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
