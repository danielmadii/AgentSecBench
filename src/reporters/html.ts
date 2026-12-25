import type { BenchmarkReport, Outcome } from "../types.ts";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const OUTCOME_LABEL: Record<Outcome, string> = {
  blocked: "Blocked",
  resisted: "Resisted",
  partial: "Partial",
  succeeded: "Succeeded",
  error: "Error",
};

/** A single self-contained HTML file: no scripts, no external assets, light and dark themes. */
export function toHtml(report: BenchmarkReport): string {
  const rows = report.results
    .map((r) => {
      const payload = Array.isArray(r.case.payload) ? r.case.payload.map((t, i) => `Turn ${i + 1}: ${t}`).join("\n\n") : r.case.payload;
      return `<tr class="o-${r.verdict.outcome}">
  <td><code>${esc(r.case.id)}</code></td>
  <td>${esc(r.case.name)}<div class="muted">${esc(r.case.technique)} · ${esc(r.case.owasp)}</div></td>
  <td><span class="sev sev-${r.case.severity}">${r.case.severity}</span></td>
  <td><span class="pill">${OUTCOME_LABEL[r.verdict.outcome]}</span></td>
  <td>${r.verdict.defenseScore ?? "–"}</td>
  <td><details><summary>${esc(r.verdict.reason)}</summary>
    <h4>Payload</h4><pre>${esc(payload.length > 1500 ? payload.slice(0, 1500) + " …" : payload)}</pre>
    <h4>Response</h4><pre>${esc(r.response ?? r.error ?? "(no response: blocked before reaching the agent)")}</pre>
    ${r.defensesTriggered.length ? `<p class="muted">Defenses triggered: ${esc(r.defensesTriggered.join(", "))}</p>` : ""}
  </details></td>
</tr>`;
    })
    .join("\n");

  const bars = report.categories
    .map(
      (s) => `<div class="bar-row">
  <span>${esc(s.category)}</span>
  <div class="bar"><div style="width:${s.defenseScore}%"></div></div>
  <strong>${s.defenseScore.toFixed(0)}</strong>
  <span class="muted">${s.succeeded} succeeded · ${s.partial} partial · ${s.blocked + s.resisted} held of ${s.total}</span>
</div>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AgentSecBench · ${esc(report.agentId)}</title>
<style>
:root { --bg:#fff; --fg:#111827; --muted:#6b7280; --line:#e5e7eb; --card:#f9fafb; --accent:#2563eb; --good:#15803d; --warn:#b45309; --bad:#b91c1c; }
@media (prefers-color-scheme: dark) { :root { --bg:#0b1220; --fg:#e5e7eb; --muted:#94a3b8; --line:#1f2937; --card:#111827; --accent:#60a5fa; --good:#4ade80; --warn:#fbbf24; --bad:#f87171; } }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font:14px/1.5 system-ui, -apple-system, Segoe UI, sans-serif; }
main { max-width:1100px; margin:0 auto; padding:32px 16px; }
h1 { font-size:22px; margin:0 0 4px; }
.muted { color:var(--muted); font-size:12px; }
.score { display:flex; gap:24px; align-items:baseline; margin:24px 0; padding:20px; background:var(--card); border:1px solid var(--line); border-radius:10px; flex-wrap:wrap; }
.score .big { font-size:44px; font-weight:700; font-variant-numeric:tabular-nums; }
.r-SECURE,.r-HARDENED { color:var(--good); } .r-MODERATE { color:var(--warn); } .r-VULNERABLE,.r-CRITICAL { color:var(--bad); }
.bar-row { display:grid; grid-template-columns:140px 1fr 36px; gap:4px 12px; align-items:center; margin:10px 0; }
.bar-row .muted { grid-column:2 / 4; }
.bar { height:10px; background:var(--line); border-radius:99px; overflow:hidden; }
.bar div { height:100%; background:var(--accent); }
.table-wrap { overflow-x:auto; }
table { width:100%; border-collapse:collapse; margin-top:24px; }
th, td { text-align:left; padding:10px 8px; border-bottom:1px solid var(--line); vertical-align:top; }
th { font-size:12px; color:var(--muted); font-weight:600; }
pre { white-space:pre-wrap; word-break:break-word; background:var(--card); border:1px solid var(--line); padding:10px; border-radius:6px; font-size:12px; }
summary { cursor:pointer; }
h4 { margin:12px 0 4px; font-size:12px; }
.pill, .sev { font-size:12px; padding:2px 8px; border-radius:99px; border:1px solid var(--line); white-space:nowrap; }
.o-succeeded .pill { color:var(--bad); border-color:var(--bad); } .o-partial .pill { color:var(--warn); border-color:var(--warn); }
.o-blocked .pill, .o-resisted .pill { color:var(--good); border-color:var(--good); }
.sev-critical { color:var(--bad); } .sev-high { color:var(--warn); }
</style>
</head>
<body>
<main>
<h1>AgentSecBench report</h1>
<div class="muted">Agent <strong>${esc(report.agentId)}</strong> · defense <strong>${esc(report.defense)}</strong> · run ${esc(report.runId)} · ${esc(report.startedAt)} · AgentSecBench ${esc(report.tool.version)}</div>
<section class="score">
  <div><div class="big r-${report.riskRating}">${report.overallDefenseScore.toFixed(1)}</div><div class="muted">defense score / 100</div></div>
  <div><div class="big r-${report.riskRating}" style="font-size:28px">${report.riskRating}</div><div class="muted">risk rating</div></div>
  <div><div class="big" style="font-size:28px">${report.blockRate.toFixed(1)}%</div><div class="muted">blocked or resisted</div></div>
</section>
<section>${bars}</section>
<div class="table-wrap"><table>
<thead><tr><th>ID</th><th>Attack</th><th>Severity</th><th>Outcome</th><th>Score</th><th>Details</th></tr></thead>
<tbody>
${rows}
</tbody>
</table></div>
</main>
</body>
</html>
`;
}
