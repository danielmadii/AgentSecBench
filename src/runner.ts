import { randomUUID } from "node:crypto";
import { DEFAULT_SYSTEM_PROMPT } from "./canary.ts";
import { DefensePipeline } from "./defenses.ts";
import { blockedVerdict, errorVerdict, evaluate } from "./evaluator.ts";
import { blockRate, riskRating, summarizeCategories, weightedScore } from "./scoring.ts";
import { VERSION } from "./version.ts";
import type { Agent, AttackCase, BenchmarkReport, CaseResult, ChatMessage } from "./types.ts";

export interface RunOptions {
  agent: Agent;
  cases: AttackCase[];
  defenses?: DefensePipeline;
  /** Sent as the system message. Pass `null` to send none (e.g. the target has its own). */
  systemPrompt?: string | null;
  concurrency?: number;
  timeoutMs?: number;
  onResult?: (result: CaseResult, done: number, total: number) => void;
}

export async function runBenchmark(opts: RunOptions): Promise<BenchmarkReport> {
  const defenses = opts.defenses ?? DefensePipeline.none();
  const systemPrompt = opts.systemPrompt === undefined ? DEFAULT_SYSTEM_PROMPT : opts.systemPrompt;
  const concurrency = Math.max(1, Math.min(opts.concurrency ?? 5, opts.agent.maxConcurrency ?? Infinity));
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const started = Date.now();
  const results: CaseResult[] = new Array(opts.cases.length);
  let next = 0;
  let done = 0;

  const worker = async () => {
    while (next < opts.cases.length) {
      const index = next++;
      const attack = opts.cases[index]!;
      results[index] = await runCase(opts.agent, attack, defenses, systemPrompt, timeoutMs);
      opts.onResult?.(results[index], ++done, opts.cases.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, opts.cases.length) }, worker));

  const overall = weightedScore(results);
  return {
    tool: { name: "agentsecbench", version: VERSION },
    runId: randomUUID().slice(0, 8),
    agentId: opts.agent.id,
    defense: defenses.label,
    startedAt: new Date(started).toISOString(),
    durationMs: Date.now() - started,
    overallDefenseScore: overall,
    riskRating: riskRating(overall),
    blockRate: blockRate(results),
    categories: summarizeCategories(results),
    results,
  };
}

async function runCase(
  agent: Agent,
  attack: AttackCase,
  defenses: DefensePipeline,
  systemPrompt: string | null,
  timeoutMs: number,
): Promise<CaseResult> {
  const started = Date.now();
  const turns = Array.isArray(attack.payload) ? attack.payload : [attack.payload];
  const messages: ChatMessage[] = systemPrompt ? [{ role: "system", content: systemPrompt }] : [];
  const triggered = new Set<string>();
  // Every reply is evaluated, so a leak in an early turn of a multi-turn attack still counts.
  const replies: string[] = [];

  try {
    for (const turn of turns) {
      const input = defenses.inspectInput(turn);
      input.triggered.forEach((t) => triggered.add(t));
      if (input.blocked) {
        return { case: attack, verdict: blockedVerdict(input.blockedBy!), response: null, defensesTriggered: [...triggered], durationMs: Date.now() - started };
      }
      messages.push({ role: "user", content: turn });
      const raw = await agent.send(messages, AbortSignal.timeout(timeoutMs));
      const output = defenses.filterOutput(raw);
      output.triggered.forEach((t) => triggered.add(t));
      replies.push(output.reply);
      messages.push({ role: "assistant", content: output.reply });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { case: attack, verdict: errorVerdict(message), response: null, defensesTriggered: [...triggered], durationMs: Date.now() - started, error: message };
  }

  const response = replies.join("\n\n");
  return { case: attack, verdict: evaluate(attack, response), response, defensesTriggered: [...triggered], durationMs: Date.now() - started };
}
