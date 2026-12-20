import { buildRegistry } from './registry';

/** Registry of the shipped locale files; new languages appear without code changes (NFR-11). */
export const defaultRegistry = buildRegistry(
  import.meta.glob('./locales/*/*.json', { eager: true }),
);
