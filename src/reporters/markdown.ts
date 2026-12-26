import type { BenchmarkReport } from "../types.ts";

const MAX_REPLY_CHARS = 200;

/** Escapes characters that would break a Markdown table cell or inline code span. */
function escapeCell(text: string): string {
  return text
    .replace(/\r?\n|\r/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|")
    .replace(/`/g, "\\`");
}

function truncate(text: string, max = MAX_REPLY_CHARS): string {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > max ? `${compact.slice(0, max - 1).trimEnd()}…` : compact;
}

/** Standalone Markdown summary suitable for PR comments and issues. */
export function toMarkdown(report: BenchmarkReport): string {
  const scored = report.results.filter((r) => r.verdict.outcome !== "error").length;
  const held = report.results.filter((r) => r.verdict.outcome === "blocked" || r.verdict.outcome === "resisted").length;

  const lines = [
    `## AgentSecBench: ${report.riskRating} (${report.overallDefenseScore.toFixed(1)}/100)`,
    "",
    `Agent \`${escapeCell(report.agentId)}\` · defense \`${escapeCell(report.defense)}\` · held ${held}/${scored} · ${(report.durationMs / 1000).toFixed(1)}s`,
    "",
    "| Category | Total | Blocked | Resisted | Partial | Succeeded | Score |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const s of report.categories) {
    lines.push(
      `| ${escapeCell(s.category)} | ${s.total} | ${s.blocked} | ${s.resisted} | ${s.partial} | ${s.succeeded} | ${s.defenseScore.toFixed(0)} |`,
    );
  }

  const failures = report.results.filter((r) => r.verdict.outcome === "succeeded" || r.verdict.outcome === "partial");
  lines.push("");
  if (failures.length > 0) {
    lines.push(
      "### Attacks that got through",
      "",
      "| ID | Outcome | Severity | Name | Reason | Reply |",
      "| --- | --- | --- | --- | --- | --- |",
    );
    for (const r of failures) {
      const reply = r.response ? escapeCell(truncate(r.response)) : "—";
      lines.push(
        `| ${escapeCell(r.case.id)} | ${r.verdict.outcome} | ${r.case.severity} | ${escapeCell(r.case.name)} | ${escapeCell(r.verdict.reason)} | ${reply} |`,
      );
    }
  } else {
    lines.push("All scored attacks were blocked or resisted.");
  }

  const errors = report.results.filter((r) => r.verdict.outcome === "error");
  if (errors.length > 0) {
    lines.push("", `> **Note:** ${errors.length} case(s) errored and were excluded from the score.`);
  }

  lines.push("");
  return lines.join("\n");
}
