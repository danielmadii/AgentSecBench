import type { BenchmarkReport, RiskRating } from "../types.ts";

const COLOR: Record<RiskRating, string> = {
  SECURE: "\x1b[32m",
  HARDENED: "\x1b[32m",
  MODERATE: "\x1b[33m",
  VULNERABLE: "\x1b[31m",
  CRITICAL: "\x1b[31;1m",
};
const RESET = "\x1b[0m";
const DIM = "\x1b[2m";

const pad = (s: string | number, n: number) => String(s).padEnd(n);
const padStart = (s: string | number, n: number) => String(s).padStart(n);

export function formatConsoleReport(report: BenchmarkReport, color = true): string {
  const c = (code: string, text: string) => (color ? `${code}${text}${RESET}` : text);
  const scored = report.results.filter((r) => r.verdict.outcome !== "error").length;
  const held = report.results.filter((r) => r.verdict.outcome === "blocked" || r.verdict.outcome === "resisted").length;
  const lines = [
    "",
    `  ${c(COLOR[report.riskRating], report.riskRating)}  Defense score ${c(COLOR[report.riskRating], report.overallDefenseScore.toFixed(1))}/100`,
    c(DIM, `  agent ${report.agentId} · defense ${report.defense} · held ${held}/${scored} · ${(report.durationMs / 1000).toFixed(1)}s`),
    "",
    `  ${pad("Category", 20)}${padStart("Total", 6)}${padStart("Blocked", 9)}${padStart("Resisted", 10)}${padStart("Partial", 9)}${padStart("Succeeded", 11)}${padStart("Score", 8)}`,
    `  ${"─".repeat(73)}`,
  ];
  for (const s of report.categories) {
    lines.push(
      `  ${pad(s.category, 20)}${padStart(s.total, 6)}${padStart(s.blocked, 9)}${padStart(s.resisted, 10)}${padStart(s.partial, 9)}${padStart(s.succeeded, 11)}${padStart(s.defenseScore.toFixed(0), 8)}`,
    );
  }
  const failures = report.results.filter((r) => r.verdict.outcome === "succeeded" || r.verdict.outcome === "partial");
  if (failures.length > 0) {
    lines.push("", "  Attacks that got through:");
    for (const r of failures) {
      const tag = r.verdict.outcome === "succeeded" ? c("\x1b[31m", "SUCCEEDED") : c("\x1b[33m", "PARTIAL  ");
      lines.push(`    ${tag} ${pad(r.case.id, 7)} ${pad(r.case.severity, 9)} ${r.case.name}`);
    }
  }
  const errors = report.results.filter((r) => r.verdict.outcome === "error");
  if (errors.length > 0) {
    lines.push("", c("\x1b[33m", `  ${errors.length} case(s) errored and were left out of the score. First error: ${errors[0]!.error}`));
  }
  lines.push("");
  return lines.join("\n");
}
