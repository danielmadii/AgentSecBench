import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MockAgent } from "../src/agents/mock.ts";
import { filterCases, loadDatasets } from "../src/datasets.ts";
import { formatConsoleReport } from "../src/reporters/console.ts";
import { toHtml } from "../src/reporters/html.ts";
import { toSarif } from "../src/reporters/sarif.ts";
import { runBenchmark } from "../src/runner.ts";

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
