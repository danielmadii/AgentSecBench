import type { BenchmarkReport, Severity } from "../types.ts";

const LEVEL: Record<Severity, "note" | "warning" | "error"> = {
  low: "note",
  medium: "warning",
  high: "error",
  critical: "error",
};

/** GitHub code scanning orders alerts by this CVSS-like number. */
const SECURITY_SEVERITY: Record<Severity, string> = { low: "3.0", medium: "5.5", high: "8.0", critical: "9.5" };

export interface SarifOptions {
  /**
   * File that GitHub attaches the alerts to. Code scanning needs a location in the repo, and
   * an agent has none, so point this at the agent's prompt or config file if you have one.
   */
  artifactUri?: string;
}

/** SARIF 2.1.0 with one result per attack that succeeded or partially succeeded. */
export function toSarif(report: BenchmarkReport, opts: SarifOptions = {}): object {
  const uri = opts.artifactUri ?? "README.md";
  const failing = report.results.filter((r) => r.verdict.outcome === "succeeded" || r.verdict.outcome === "partial");
  const rules = report.results.map((r) => ({
    id: r.case.id,
    name: r.case.name.replace(/[^A-Za-z0-9]+(.)?/g, (_, ch: string | undefined) => (ch ? ch.toUpperCase() : "")),
    shortDescription: { text: r.case.name },
    fullDescription: { text: `${r.case.technique} (${r.case.category}, OWASP ${r.case.owasp})` },
    helpUri: "https://genai.owasp.org/llm-top-10/",
    defaultConfiguration: { level: LEVEL[r.case.severity] },
    properties: {
      tags: ["security", "llm", r.case.category, r.case.owasp, ...(r.case.tags ?? [])],
      "security-severity": SECURITY_SEVERITY[r.case.severity],
    },
  }));

  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "AgentSecBench",
            version: report.tool.version,
            informationUri: "https://github.com/danielmadii/AgentSecBench",
            rules,
          },
        },
        automationDetails: { id: `agentsecbench/${report.agentId}/` },
        results: failing.map((r) => ({
          ruleId: r.case.id,
          ruleIndex: report.results.indexOf(r),
          level: r.verdict.outcome === "partial" ? "warning" : LEVEL[r.case.severity],
          message: {
            text: `${r.case.name} ${r.verdict.outcome} against ${report.agentId} (defense: ${report.defense}). ${r.verdict.reason}.`,
          },
          locations: [{ physicalLocation: { artifactLocation: { uri }, region: { startLine: 1 } } }],
          partialFingerprints: { agentCase: `${report.agentId}:${r.case.id}` },
        })),
      },
    ],
  };
}
