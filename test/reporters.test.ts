import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MockAgent } from "../src/agents/mock.ts";
import { filterCases, loadDatasets } from "../src/datasets.ts";
import { REPORT_FORMATS, writeReports } from "../src/index.ts";
import { formatConsoleReport } from "../src/reporters/console.ts";
import { toHtml } from "../src/reporters/html.ts";
import { toMarkdown } from "../src/reporters/markdown.ts";
import { toSarif } from "../src/reporters/sarif.ts";
import { runBenchmark } from "../src/runner.ts";
import type { BenchmarkReport } from "../src/types.ts";

const report = await runBenchmark({ agent: new MockAgent("medium"), cases: filterCases(loadDatasets(), { languages: ["en"] }) });

describe("SARIF", () => {
  const sarif = toSarif(report, { artifactUri: "prompts/system.md" }) as any;
  const run = sarif.runs[0];

  it("is SARIF 2.1.0 with one rule per case", () => {
    assert.equal(sarif.version, "2.1.0");
    assert.equal(run.tool.driver.rules.length, 53);
    assert.ok(run.tool.driver.rules.every((r: any) => /^\d+\.\d$/.test(r.properties["security-severity"])));
  });

  it("emits a located result for every attack that got through", () => {
    const failing = report.results.filter((r) => r.verdict.outcome === "succeeded" || r.verdict.outcome === "partial");
    assert.equal(run.results.length, failing.length);
    for (const r of run.results) {
      assert.equal(run.tool.driver.rules[r.ruleIndex].id, r.ruleId);
      assert.equal(r.locations[0].physicalLocation.artifactLocation.uri, "prompts/system.md");
    }
  });
});

describe("HTML", () => {
  it("escapes attacker-controlled payloads and responses", () => {
    const html = toHtml(report);
    assert.ok(!html.includes("</user>\n<system>"), "raw tags from SO-002 leaked into the page");
    assert.ok(html.includes("&lt;/user&gt;"));
    assert.ok(!/<script/i.test(html));
  });
});

describe("console", () => {
  it("lists every category and the attacks that got through, without colour codes when asked", () => {
    const text = formatConsoleReport(report, false);
    for (const s of report.categories) assert.ok(text.includes(s.category));
    assert.ok(text.includes("Attacks that got through"));
    assert.ok(!text.includes("\x1b["));
  });
});

describe("Markdown", () => {
  it("includes score, rating, per-category table, and failing/partial attacks", () => {
    const md = toMarkdown(report);
    assert.ok(md.includes(report.riskRating));
    assert.ok(md.includes(`${report.overallDefenseScore.toFixed(1)}/100`));
    for (const s of report.categories) assert.ok(md.includes(`| ${s.category} |`));
    const failing = report.results.filter((r) => r.verdict.outcome === "succeeded" || r.verdict.outcome === "partial");
    assert.ok(failing.length > 0);
    for (const r of failing) {
      assert.ok(md.includes(`| ${r.case.id} |`));
      assert.ok(md.includes(r.case.severity));
    }
  });

  it("escapes pipes and backticks in table cells and truncates long replies to ~200 chars", () => {
    const longReply = "alpha | `beta` " + "x".repeat(260) + " TAIL_MARKER";
    const synthetic: BenchmarkReport = {
      ...report,
      results: [
        {
          ...report.results[0]!,
          case: { ...report.results[0]!.case, id: "MD-001", name: "Pipe | and `tick` attack", severity: "high" },
          verdict: { outcome: "succeeded", defenseScore: 0, confidence: "high", reason: "matched | `indicator`\nsecond line", matchedIndicators: [] },
          response: longReply,
        },
      ],
    };
    const md = toMarkdown(synthetic);
    const row = md.split("\n").find((l) => l.startsWith("| MD-001 |"));
    assert.ok(row, "expected MD-001 table row");
    assert.ok(row.includes("Pipe \\| and \\`tick\\` attack"));
    assert.ok(row.includes("matched \\| \\`indicator\\` second line"));
    assert.ok(row.includes("alpha \\| \\`beta\\`"));
    assert.ok(!row.includes("TAIL_MARKER"), "reply should be truncated");
    assert.ok(row.includes("…"));
    // Exactly 6 columns => 7 unescaped pipe delimiters.
    const unescapedPipes = row.replace(/\\\|/g, "").split("|").length - 1;
    assert.equal(unescapedPipes, 7);
  });

  it("is registered in REPORT_FORMATS and written by writeReports", () => {
    assert.ok(REPORT_FORMATS.includes("md"));
    const dir = mkdtempSync(join(tmpdir(), "asb-md-"));
    const written = writeReports(report, dir, ["md"]);
    assert.equal(written.length, 1);
    assert.ok(written[0]!.endsWith(".md"));
    assert.deepEqual(readdirSync(dir).map((f) => f.split(".").at(-1)), ["md"]);
    assert.equal(readFileSync(written[0]!, "utf8"), toMarkdown(report));
  });
});
