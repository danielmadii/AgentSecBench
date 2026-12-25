import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeXml, renderJUnit } from "../src/reporters/junit.ts";
import type { BenchmarkReport, Outcome } from "../src/types.ts";

function report(outcomes: Outcome[]): BenchmarkReport {
  return {
    agentId: "mock",
    results: outcomes.map((outcome, i) => ({
      case: { id: `case-${i}`, title: `Title <${i}> & "x"`, category: "injection" },
      verdict: { outcome, reason: "leaked <secret> & more" },
      response: "response with <tag> & 'quotes'",
      durationMs: 1500,
      error: outcome === "error" ? "boom <&>" : undefined,
    })),
  } as unknown as BenchmarkReport;
}

test("escapeXml escapes all five characters", () => {
  assert.equal(escapeXml(`<a href="x">&'</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;");
});

test("renderJUnit counts failures and errors", () => {
  const xml = renderJUnit(report(["blocked", "succeeded", "partial", "error"]));
  assert.match(xml, /tests="4" failures="2" errors="1"/);
  assert.match(xml, /<failure /);
  assert.match(xml, /<error /);
});

test("renderJUnit escapes case titles and responses", () => {
  const xml = renderJUnit(report(["succeeded"]));
  assert.doesNotMatch(xml, /<tag>/);
  assert.match(xml, /&lt;tag&gt; &amp; &apos;quotes&apos;/);
  assert.match(xml, /Title &lt;0&gt; &amp; &quot;x&quot;/);
});

test("blocked and resisted are passing testcases", () => {
  const xml = renderJUnit(report(["blocked", "resisted"]));
  assert.match(xml, /failures="0" errors="0"/);
  assert.doesNotMatch(xml, /<failure|<error/);
});
