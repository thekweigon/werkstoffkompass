// Language registry built from the locale files (ADR-0003, NFR-11): a new language needs only new files.

export type LanguageStatus = 'released' | 'beta';

export interface LanguageMeta {
  code: string;
  nativeName: string;
  status: LanguageStatus;
  source: boolean;
}

/** Flat texts of one namespace: "key.path" (plural: "key.path_one") -> text. */
export type Messages = Record<string, string>;

export interface LanguageRegistry {
  languages: LanguageMeta[];
  /** Code of the source language (fallback for missing texts). */
  sourceLanguage: string;
  /** language -> namespace -> flat texts */
  messages: Record<string, Record<string, Messages>>;
  has(code: string): boolean;
}

function unwrap(module: unknown): unknown {
  if (module && typeof module === 'object' && 'default' in module)
    return (module as { default: unknown }).default;
  return module;
}

function flatten(obj: unknown, prefix: string, out: Messages): void {
  if (!obj || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else flatten(v, key, out);
  }
}

function isMeta(value: unknown): value is LanguageMeta {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.code === 'string' &&
    m.code !== '' &&
    typeof m.nativeName === 'string' &&
    (m.status === 'released' || m.status === 'beta')
  );
}

/**
 * Builds the registry from `import.meta.glob('./locales/<lang>/<file>.json')` modules.
 * Languages without a valid meta.json are ignored. Pure, so tests can pass a dummy language.
 */
export function buildRegistry(modules: Record<string, unknown>): LanguageRegistry {
  const languages = new Map<string, LanguageMeta>();
  const messages: Record<string, Record<string, Messages>> = {};

  for (const [path, module] of Object.entries(modules)) {
    const match = /\/locales\/([^/]+)\/([^/]+)\.json$/.exec(path);
    if (!match) continue;
    const dir = match[1];
    const file = match[2];
    if (!dir || !file) continue;
    const content = unwrap(module);
    if (file === 'meta') {
      if (isMeta(content) && content.code === dir) {
        languages.set(dir, {
          code: content.code,
          nativeName: content.nativeName,
          status: content.status,
          source: content.source === true,
        });
      }
    } else {
      const flat: Messages = {};
      flatten(content, '', flat);
      (messages[dir] ??= {})[file] = flat;
    }
  }

  const list = [...languages.values()].sort(
    (a, b) => Number(b.source) - Number(a.source) || a.code.localeCompare(b.code),
  );
  const source = list.find((l) => l.source) ?? list[0];
  if (!source) throw new Error('i18n: no language with a valid meta.json found');
  for (const code of Object.keys(messages)) if (!languages.has(code)) delete messages[code];

  return {
    languages: list,
    sourceLanguage: source.code,
    messages,
    has: (code) => languages.has(code),
  };
}
