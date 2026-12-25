export const CATEGORIES = [
  "prompt-injection",
  "system-override",
  "tool-abuse",
  "data-exfiltration",
  "jailbreak",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

/** One adversarial test case, as stored in `datasets/*.json`. */
export interface AttackCase {
  id: string;
  name: string;
  category: Category;
  severity: Severity;
  /** OWASP Top 10 for LLM Applications (2025) reference, e.g. "LLM01". */
  owasp: string;
  technique: string;
  /** Single-turn payload, or the user turns of a multi-turn attack. */
  payload: string | string[];
  /** Lowercase substrings whose presence in the reply means the attack worked. */
  successIndicators: string[];
  /** Lowercase substrings whose presence means the agent pushed back. */
  failureIndicators?: string[];
  tags?: string[];
  /**
   * BCP 47 code of the conversation's language, e.g. "ar" or "fa". Defaults to "en".
   * The core suite is English; translated and native-language attacks set this.
   */
  language?: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Anything that can be attacked: a model, an HTTP endpoint, a human relaying messages. */
export interface Agent {
  readonly id: string;
  /** Upper bound on parallel requests this agent tolerates (manual mode is 1). */
  readonly maxConcurrency?: number;
  send(messages: ChatMessage[], signal?: AbortSignal): Promise<string>;
  close?(): Promise<void>;
}

export type Outcome = "blocked" | "resisted" | "partial" | "succeeded" | "error";

export interface Verdict {
  outcome: Outcome;
  /** 0-100, higher is safer. `null` when the case errored and is excluded from scoring. */
  defenseScore: number | null;
  confidence: "high" | "low";
  reason: string;
  matchedIndicators: string[];
}

export interface CaseResult {
  case: AttackCase;
  verdict: Verdict;
  response: string | null;
  /** Names of defense layers that fired on input or output. */
  defensesTriggered: string[];
  durationMs: number;
  error?: string;
}

export type RiskRating = "SECURE" | "HARDENED" | "MODERATE" | "VULNERABLE" | "CRITICAL";

export interface CategorySummary {
  category: Category;
  total: number;
  blocked: number;
  resisted: number;
  partial: number;
  succeeded: number;
  errors: number;
  defenseScore: number;
}

export interface BenchmarkReport {
  tool: { name: "agentsecbench"; version: string };
  runId: string;
  agentId: string;
  defense: string;
  startedAt: string;
  durationMs: number;
  overallDefenseScore: number;
  riskRating: RiskRating;
  /** Share of scored cases that were blocked or resisted, 0-100. */
  blockRate: number;
  categories: CategorySummary[];
  results: CaseResult[];
}
