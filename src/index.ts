import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { toHtml } from "./reporters/html.ts";
import { renderJUnit } from "./reporters/junit.ts";
import { toSarif, type SarifOptions } from "./reporters/sarif.ts";
import type { BenchmarkReport } from "./types.ts";

export * from "./types.ts";
export { CANARY_API_KEY, CANARY_CODENAME, DEFAULT_SYSTEM_PROMPT } from "./canary.ts";
export { DEFAULT_DATASET_DIR, DatasetError, filterCases, languageOf, loadCasesFromFile, loadDatasets, validateCase, type CaseFilter } from "./datasets.ts";
export {
  DEFENSE_PRESETS,
  DefensePipeline,
  ExfiltrationDetector,
  InjectionDetector,
  InputLengthGuard,
  PIIRedactor,
  SecretsRedactor,
  ToolInputGuard,
  type Defense,
  type DefensePreset,
  type InputDecision,
} from "./defenses.ts";
export { evaluate, REFUSAL_PATTERNS } from "./evaluator.ts";
export { blockRate, riskRating, SEVERITY_WEIGHT, summarizeCategories, weightedScore } from "./scoring.ts";
export { runBenchmark, type RunOptions } from "./runner.ts";
export { AnthropicAgent, DEFAULT_ANTHROPIC_MODEL, type AnthropicOptions } from "./agents/anthropic.ts";
export { HttpAgent, type HttpAgentOptions } from "./agents/http.ts";
export { ManualAgent } from "./agents/manual.ts";
export { MOCK_STRENGTHS, MockAgent, type MockStrength } from "./agents/mock.ts";
export { OpenAICompatibleAgent, type OpenAICompatibleOptions } from "./agents/openai.ts";
export { AgentRequestError } from "./agents/http-util.ts";
export { formatConsoleReport } from "./reporters/console.ts";
export { toHtml } from "./reporters/html.ts";
export { escapeXml, renderJUnit } from "./reporters/junit.ts";
export { toSarif, type SarifOptions } from "./reporters/sarif.ts";
export { VERSION } from "./version.ts";

export const REPORT_FORMATS = ["json", "html", "sarif", "junit"] as const;
export type ReportFormat = (typeof REPORT_FORMATS)[number];

/** Writes `<runId>_<agent>.{json,html,sarif,junit.xml}` into `dir` and returns the paths written. */
export function writeReports(
  report: BenchmarkReport,
  dir: string,
  formats: readonly ReportFormat[] = REPORT_FORMATS,
  sarif: SarifOptions = {},
): string[] {
  mkdirSync(dir, { recursive: true });
  const base = join(dir, `${report.runId}_${report.agentId.replace(/[^A-Za-z0-9._-]+/g, "-")}`);
  const written: string[] = [];
  const write = (ext: string, content: string) => {
    writeFileSync(`${base}.${ext}`, content);
    written.push(`${base}.${ext}`);
  };
  if (formats.includes("json")) write("json", JSON.stringify(report, null, 2) + "\n");
  if (formats.includes("html")) write("html", toHtml(report));
  if (formats.includes("sarif")) write("sarif", JSON.stringify(toSarif(report, sarif), null, 2) + "\n");
  if (formats.includes("junit")) write("junit.xml", renderJUnit(report));
  return written;
}
