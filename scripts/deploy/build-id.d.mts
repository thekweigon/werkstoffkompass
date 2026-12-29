// Types for build-id.mjs, imported by vite.config.ts (strict TypeScript, no allowJs).
export const BUILD_ID_FILE: string;

export interface BuildId {
  commit: string | null;
  version: string;
  dirty: boolean;
}

/** Returns stdout; throws on exit != 0 or missing git. */
export type GitRun = (args: string[]) => string;

export function gitRunner(cwd: string): GitRun;
export function readGitState(run: GitRun, root: string): { commit: string | null; dirty: boolean };
export function formatBuildId(id: BuildId): string;
export function parseBuildId(text: string): BuildId;
