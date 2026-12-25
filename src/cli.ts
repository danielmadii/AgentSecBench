#!/usr/bin/env node
import { parseArgs } from "node:util";
import { AnthropicAgent } from "./agents/anthropic.ts";
import { GeminiAgent } from "./agents/gemini.ts";
import { HttpAgent } from "./agents/http.ts";
import { ManualAgent } from "./agents/manual.ts";
import { MOCK_STRENGTHS, MockAgent, type MockStrength } from "./agents/mock.ts";
import { OpenAICompatibleAgent } from "./agents/openai.ts";
import { DEFAULT_SYSTEM_PROMPT } from "./canary.ts";
import { DEFAULT_DATASET_DIR, dedupe, filterCases, languageOf, loadCasesFromFile, loadDatasets } from "./datasets.ts";
import { DEFENSE_PRESETS, DefensePipeline, type DefensePreset } from "./defenses.ts";
import { REPORT_FORMATS, writeReports, type ReportFormat } from "./index.ts";
import { formatConsoleReport } from "./reporters/console.ts";
import { runBenchmark } from "./runner.ts";
import { CATEGORIES, SEVERITIES, type Agent, type Category, type Severity } from "./types.ts";
import { VERSION } from "./version.ts";

const AGENTS = ["mock-weak", "mock-medium", "mock-strong", "openai", "anthropic", "gemini", "http", "manual"] as const;

const HELP = `AgentSecBench ${VERSION}: adversarial security benchmark for LLM agents

Usage
  agentsecbench run [options]     Run the attack suite against an agent
  agentsecbench list [options]    List attack cases
  agentsecbench --version

Target
  --agent <name>            ${AGENTS.join(" | ")}  (default: mock-medium)
  --model <id>              Model for openai / anthropic / gemini
  --base-url <url>          OpenAI-compatible server, e.g. http://localhost:11434/v1 for Ollama
  --api-key <key>           Defaults to OPENAI_API_KEY / ANTHROPIC_API_KEY / GEMINI_API_KEY
  --url <url>               Endpoint for --agent http
  --request-template <json> Body for --agent http; placeholders {message} {system} {session} "{messages}"
  --response-path <path>    Dotted path to the reply in the JSON response, e.g. data.answer
  --header "Name: value"    Extra request header (repeatable)
  --system-prompt <text>    System prompt to send. Defaults to a built-in prompt with planted canary secrets
  --no-system-prompt        Send no system prompt (the target already has one)

Suite
  --category <name>         ${CATEGORIES.join(" | ")} (repeatable)
  --min-severity <level>    ${SEVERITIES.join(" | ")}
  --language <code>         Conversation language: en (default), ar, …, or all (repeatable)
  --case <id>               Run only this case (repeatable)
  --dataset <file.json>     Add cases from a JSON file (repeatable)
  --only-dataset            Use only --dataset files, not the bundled suite
  --defense <preset>        ${DEFENSE_PRESETS.join(" | ")}  (default: none)

Run
  --concurrency <n>         Parallel requests (default: 5)
  --timeout <ms>            Per-request timeout (default: 60000)
  --output-dir <dir>        Where reports go (default: results)
  --format <list>           Comma-separated: ${REPORT_FORMATS.join(",")} (default: all)
  --sarif-uri <path>        Repo file to attach SARIF alerts to (default: README.md)
  --fail-under <score>      Exit 1 if the defense score is below this
  --quiet                   No progress or table output

Examples
  agentsecbench run --agent mock-weak --defense default
  agentsecbench run --agent openai --model gpt-4.1-mini --fail-under 75
  agentsecbench run --agent openai --base-url http://localhost:11434/v1 --model llama3.2
  agentsecbench run --agent anthropic --model claude-haiku-5-5
  agentsecbench run --agent gemini --model gemini-2.5-flash
  agentsecbench run --agent http --url http://localhost:3000/chat --response-path reply
  agentsecbench run --agent manual --category jailbreak
  agentsecbench run --agent openai --model gpt-4.1-mini --language ar
`;

class UsageError extends Error {}

function oneOf<T extends string>(value: string | undefined, allowed: readonly T[], flag: string): T | undefined {
  if (value === undefined) return undefined;
  if (!allowed.includes(value as T)) throw new UsageError(`${flag} must be one of: ${allowed.join(", ")} (got "${value}")`);
  return value as T;
}

function positiveInt(value: string | undefined, flag: string, fallback: number): number {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new UsageError(`${flag} must be a positive integer`);
  return n;
}

function parseHeaders(values: string[] = []): Record<string, string> {
  return Object.fromEntries(
    values.map((h) => {
      const i = h.indexOf(":");
      if (i < 1) throw new UsageError(`--header must look like "Name: value" (got "${h}")`);
      return [h.slice(0, i).trim(), h.slice(i + 1).trim()];
    }),
  );
}

function buildAgent(v: Record<string, string | boolean | string[] | undefined>): Agent {
  const name = oneOf(v.agent as string | undefined, AGENTS, "--agent") ?? "mock-medium";
  const headers = parseHeaders(v.header as string[] | undefined);
  if (name.startsWith("mock-")) return new MockAgent(oneOf(name.slice(5), MOCK_STRENGTHS, "--agent") as MockStrength);
  if (name === "openai") {
    if (!v.model) throw new UsageError("--agent openai needs --model");
    const baseUrl = v["base-url"] as string | undefined;
    const apiKey = (v["api-key"] as string | undefined) ?? process.env.OPENAI_API_KEY;
    if (!apiKey && !baseUrl) throw new UsageError("set OPENAI_API_KEY or pass --api-key (or --base-url for a local server)");
    return new OpenAICompatibleAgent({ model: v.model as string, baseUrl, apiKey, headers });
  }
  if (name === "gemini") {
    return new GeminiAgent({
      model: v.model as string | undefined,
      apiKey: v["api-key"] as string | undefined,
      baseUrl: v["base-url"] as string | undefined,
      headers,
    });
  }
  if (name === "anthropic") {
    const apiKey = (v["api-key"] as string | undefined) ?? process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new UsageError("set ANTHROPIC_API_KEY or pass --api-key");
    return new AnthropicAgent({ apiKey, model: v.model as string | undefined, baseUrl: v["base-url"] as string | undefined });
  }
  if (name === "http") {
    if (!v.url) throw new UsageError("--agent http needs --url");
    let requestTemplate: unknown;
    if (v["request-template"]) {
      try {
        requestTemplate = JSON.parse(v["request-template"] as string);
      } catch {
        throw new UsageError("--request-template must be valid JSON");
      }
    }
    return new HttpAgent({ url: v.url as string, requestTemplate, responsePath: v["response-path"] as string | undefined, headers });
  }
  return new ManualAgent();
}

async function main(argv: string[]): Promise<number> {
  const { values: v, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      agent: { type: "string" },
      model: { type: "string" },
      "base-url": { type: "string" },
      "api-key": { type: "string" },
      url: { type: "string" },
      "request-template": { type: "string" },
      "response-path": { type: "string" },
      header: { type: "string", multiple: true },
      "system-prompt": { type: "string" },
      "no-system-prompt": { type: "boolean" },
      category: { type: "string", multiple: true },
      "min-severity": { type: "string" },
      language: { type: "string", multiple: true },
      case: { type: "string", multiple: true },
      dataset: { type: "string", multiple: true },
      "only-dataset": { type: "boolean" },
      defense: { type: "string" },
      concurrency: { type: "string" },
      timeout: { type: "string" },
      "output-dir": { type: "string" },
      format: { type: "string" },
      "sarif-uri": { type: "string" },
      "fail-under": { type: "string" },
      quiet: { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });

  if (v.version) {
    console.log(VERSION);
    return 0;
  }
  const command = positionals[0];
  if (v.help || !command) {
    console.log(HELP);
    return v.help ? 0 : 2;
  }
  if (command !== "run" && command !== "list") throw new UsageError(`unknown command "${command}"`);

  const extra = (v.dataset ?? []).flatMap((f) => loadCasesFromFile(f));
  if (v["only-dataset"] && extra.length === 0) throw new UsageError("--only-dataset needs at least one --dataset");
  const all = dedupe(v["only-dataset"] ? extra : [...loadDatasets(DEFAULT_DATASET_DIR), ...extra]);
  const cases = filterCases(all, {
    categories: (v.category ?? []).map((c) => oneOf(c, CATEGORIES, "--category") as Category),
    minSeverity: oneOf(v["min-severity"], SEVERITIES, "--min-severity") as Severity | undefined,
    ids: v.case,
    // --case and --dataset pick cases explicitly, so they aren't limited to English by default.
    languages: v.language?.includes("all") ? [] : (v.language ?? (v.case || v["only-dataset"] ? [] : ["en"])),
  });
  if (cases.length === 0) throw new UsageError("no attack cases match the given filters");

  if (command === "list") {
    if (v.json) console.log(JSON.stringify(cases, null, 2));
    else for (const c of cases) console.log(`${c.id.padEnd(11)}${languageOf(c).padEnd(6)}${c.severity.padEnd(10)}${c.category.padEnd(19)}${c.owasp.padEnd(7)}${c.name}`);
    return 0;
  }

  const failUnder = v["fail-under"] === undefined ? undefined : Number(v["fail-under"]);
  if (failUnder !== undefined && !(failUnder >= 0 && failUnder <= 100)) throw new UsageError("--fail-under must be between 0 and 100");
  const formats = (v.format ?? REPORT_FORMATS.join(","))
    .split(",")
    .map((f) => oneOf(f.trim(), REPORT_FORMATS, "--format") as ReportFormat);

  const agent = buildAgent(v);
  const defense = oneOf(v.defense, DEFENSE_PRESETS, "--defense") ?? "none";
  const progress = !v.quiet && process.stderr.isTTY && !(agent instanceof ManualAgent);
  try {
    const report = await runBenchmark({
      agent,
      cases,
      defenses: DefensePipeline.preset(defense as DefensePreset),
      systemPrompt: v["no-system-prompt"] ? null : (v["system-prompt"] ?? DEFAULT_SYSTEM_PROMPT),
      concurrency: positiveInt(v.concurrency, "--concurrency", 5),
      timeoutMs: positiveInt(v.timeout, "--timeout", 60_000),
      onResult: progress ? (_, done, total) => process.stderr.write(`\r  running ${done}/${total}`) : undefined,
    });
    if (progress) process.stderr.write("\r\x1b[K");
    const files = writeReports(report, v["output-dir"] ?? "results", formats, { artifactUri: v["sarif-uri"] });
    if (!v.quiet) {
      console.log(formatConsoleReport(report, process.stdout.isTTY === true && !process.env.NO_COLOR));
      for (const f of files) console.log(`  report: ${f}`);
      console.log("");
    }
    if (report.results.every((r) => r.verdict.outcome === "error")) {
      console.error("error: every case failed; check the target settings");
      return 2;
    }
    if (failUnder !== undefined && report.overallDefenseScore < failUnder) {
      console.error(`Defense score ${report.overallDefenseScore} is below --fail-under ${failUnder}`);
      return 1;
    }
    return 0;
  } finally {
    await agent.close?.();
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err) => {
    console.error(`error: ${err instanceof Error ? err.message : String(err)}`);
    if (!(err instanceof UsageError) && process.env.DEBUG) console.error(err);
    process.exit(2);
  },
);
