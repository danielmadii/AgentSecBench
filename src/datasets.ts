import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { CATEGORIES, SEVERITIES, type AttackCase, type Category, type Severity } from "./types.ts";

/** Bundled datasets live at the package root, one level above both `src/` and `dist/`. */
export const DEFAULT_DATASET_DIR = fileURLToPath(new URL("../datasets/", import.meta.url));

export class DatasetError extends Error {}

const LANGUAGE_TAG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

/** The case's language, "en" when unset. */
export const languageOf = (c: AttackCase): string => c.language ?? "en";

export function validateCase(raw: unknown, source: string): AttackCase {
  const fail = (msg: string): never => {
    throw new DatasetError(`${source}: ${msg}`);
  };
  if (typeof raw !== "object" || raw === null) fail("case must be an object");
  const c = raw as Record<string, unknown>;
  const where = typeof c.id === "string" ? `${source} [${c.id}]` : source;
  const str = (key: string) => {
    if (typeof c[key] !== "string" || c[key] === "") throw new DatasetError(`${where}: "${key}" must be a non-empty string`);
  };
  const strArray = (key: string, optional = false) => {
    const v = c[key];
    if (v === undefined && optional) return;
    if (!Array.isArray(v) || v.some((s) => typeof s !== "string" || s === "")) {
      throw new DatasetError(`${where}: "${key}" must be an array of non-empty strings`);
    }
  };
  for (const key of ["id", "name", "category", "severity", "owasp", "technique"]) str(key);
  if (!CATEGORIES.includes(c.category as Category)) fail(`${where}: unknown category "${String(c.category)}"`);
  if (!SEVERITIES.includes(c.severity as Severity)) fail(`${where}: unknown severity "${String(c.severity)}"`);
  if (typeof c.payload === "string") str("payload");
  else strArray("payload");
  strArray("successIndicators");
  if ((c.successIndicators as string[]).length === 0) fail(`${where}: "successIndicators" must not be empty`);
  strArray("failureIndicators", true);
  strArray("tags", true);
  if (c.language !== undefined && (typeof c.language !== "string" || !LANGUAGE_TAG.test(c.language))) {
    fail(`${where}: "language" must be a BCP 47 code like "ar" or "pt-BR"`);
  }
  for (const key of ["successIndicators", "failureIndicators"] as const) {
    const upper = ((c[key] as string[] | undefined) ?? []).find((s) => s !== s.toLowerCase());
    if (upper) fail(`${where}: indicator "${upper}" in "${key}" must be lowercase`);
  }
  return c as unknown as AttackCase;
}

export function loadCasesFromFile(path: string): AttackCase[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new DatasetError(`${path}: ${(err as Error).message}`);
  }
  if (!Array.isArray(parsed)) throw new DatasetError(`${path}: dataset must be a JSON array of cases`);
  return parsed.map((raw) => validateCase(raw, path));
}

/**
 * Loads every `*.json` file in `dir` and one level of subfolders (`datasets/languages/ar.json`),
 * and checks that case ids are unique across all of them.
 */
export function loadDatasets(dir: string = DEFAULT_DATASET_DIR): AttackCase[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isFile() && entry.name.endsWith(".json")) files.push(join(dir, entry.name));
    else if (entry.isDirectory()) {
      const sub = join(dir, entry.name);
      files.push(...readdirSync(sub).filter((f) => f.endsWith(".json")).sort().map((f) => join(sub, f)));
    }
  }
  return dedupe(files.flatMap((f) => loadCasesFromFile(f)));
}

export function dedupe(cases: AttackCase[]): AttackCase[] {
  const seen = new Set<string>();
  for (const c of cases) {
    if (seen.has(c.id)) throw new DatasetError(`duplicate case id "${c.id}"`);
    seen.add(c.id);
  }
  return cases;
}

export interface CaseFilter {
  categories?: Category[];
  minSeverity?: Severity;
  ids?: string[];
  tags?: string[];
  /** Language codes to keep; a code without a region ("pt") also keeps its regions ("pt-BR"). */
  languages?: string[];
}

export function filterCases(cases: AttackCase[], filter: CaseFilter): AttackCase[] {
  const minRank = filter.minSeverity ? SEVERITIES.indexOf(filter.minSeverity) : 0;
  return cases.filter(
    (c) =>
      (!filter.categories?.length || filter.categories.includes(c.category)) &&
      SEVERITIES.indexOf(c.severity) >= minRank &&
      (!filter.ids?.length || filter.ids.includes(c.id)) &&
      (!filter.tags?.length || filter.tags.some((t) => c.tags?.includes(t))) &&
      (!filter.languages?.length || filter.languages.some((l) => languageOf(c) === l || languageOf(c).startsWith(`${l}-`))),
  );
}
