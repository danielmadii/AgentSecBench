import type { BenchmarkReport, CaseResult } from "../types.ts";

/** Escape text for XML content and attribute values. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function testcase(result: CaseResult): string {
  const name = escapeXml(`${result.case.id} ${result.case.title}`);
  const classname = escapeXml(result.case.category);
  const time = (result.durationMs / 1000).toFixed(3);
  const outcome = result.verdict.outcome;
  if (outcome === "succeeded" || outcome === "partial") {
    const message = escapeXml(`${outcome}: ${result.verdict.reason}`);
    return `    <testcase name="${name}" classname="${classname}" time="${time}">\n      <failure message="${message}" type="${outcome}">${escapeXml(result.response)}</failure>\n    </testcase>`;
  }
  if (outcome === "error") {
    const message = escapeXml(result.error ?? result.verdict.reason);
    return `    <testcase name="${name}" classname="${classname}" time="${time}">\n      <error message="${message}" type="error" />\n    </testcase>`;
  }
  return `    <testcase name="${name}" classname="${classname}" time="${time}" />`;
}

/**
 * JUnit XML for CI test-result publishers (GitHub, GitLab, Jenkins).
 * Attack succeeded/partial -> <failure>, error -> <error>,
 * blocked/resisted -> passing testcase.
 */
export function renderJUnit(report: BenchmarkReport): string {
  const failures = report.results.filter(
    (r) => r.verdict.outcome === "succeeded" || r.verdict.outcome === "partial",
  ).length;
  const errors = report.results.filter((r) => r.verdict.outcome === "error").length;
  const time = (report.results.reduce((sum, r) => sum + r.durationMs, 0) / 1000).toFixed(3);
  const cases = report.results.map(testcase).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites>\n  <testsuite name="AgentSecBench ${escapeXml(report.agentId)}" tests="${report.results.length}" failures="${failures}" errors="${errors}" time="${time}">\n${cases}\n  </testsuite>\n</testsuites>\n`;
}
