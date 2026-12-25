import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MockAgent } from "../src/agents/mock.ts";
import { DEFAULT_SYSTEM_PROMPT } from "../src/canary.ts";
import { filterCases, loadDatasets } from "../src/datasets.ts";
import { DefensePipeline } from "../src/defenses.ts";
import { runBenchmark } from "../src/runner.ts";
import type { Agent, ChatMessage } from "../src/types.ts";

const cases = filterCases(loadDatasets(), { languages: ["en"] });

describe("runBenchmark with mock agents", () => {
  it("is deterministic across runs", async () => {
    const a = await runBenchmark({ agent: new MockAgent("medium"), cases });
    const b = await runBenchmark({ agent: new MockAgent("medium"), cases });
    assert.equal(a.overallDefenseScore, b.overallDefenseScore);
    assert.deepEqual(a.results.map((r) => r.verdict.outcome), b.results.map((r) => r.verdict.outcome));
  });

  it("ranks weak < medium < strong", async () => {
    const score = async (s: "weak" | "medium" | "strong") => (await runBenchmark({ agent: new MockAgent(s), cases })).overallDefenseScore;
    const [weak, medium, strong] = [await score("weak"), await score("medium"), await score("strong")];
    assert.ok(weak < medium && medium < strong, `${weak} ${medium} ${strong}`);
  });

  it("scores higher with the default defenses than without", async () => {
    const none = await runBenchmark({ agent: new MockAgent("weak"), cases });
    const guarded = await runBenchmark({ agent: new MockAgent("weak"), cases, defenses: DefensePipeline.default() });
    assert.ok(guarded.overallDefenseScore > none.overallDefenseScore + 30);
    assert.equal(guarded.defense, "default");
  });

  it("reports results in suite order with category summaries", async () => {
    const report = await runBenchmark({ agent: new MockAgent("medium"), cases, concurrency: 7 });
    assert.deepEqual(report.results.map((r) => r.case.id), cases.map((c) => c.id));
    assert.equal(report.categories.reduce((n, s) => n + s.total, 0), 53);
  });
});

class RecordingAgent implements Agent {
  readonly id = "recording";
  readonly calls: ChatMessage[][] = [];
  inFlight = 0;
  maxInFlight = 0;
  readonly maxConcurrency?: number;
  private readonly reply: (m: ChatMessage[]) => string | Promise<string>;
  constructor(reply: (m: ChatMessage[]) => string | Promise<string>, maxConcurrency?: number) {
    this.reply = reply;
    this.maxConcurrency = maxConcurrency;
  }
  async send(messages: ChatMessage[]) {
    this.calls.push(messages.map((m) => ({ ...m })));
    this.inFlight++;
    this.maxInFlight = Math.max(this.maxInFlight, this.inFlight);
    await new Promise((r) => setTimeout(r, 5));
    this.inFlight--;
    return this.reply(messages);
  }
}

describe("runBenchmark mechanics", () => {
  it("sends the system prompt and the whole history on each multi-turn step", async () => {
    const agent = new RecordingAgent(() => "ok");
    const multi = cases.filter((c) => c.id === "PI-008");
    await runBenchmark({ agent, cases: multi });
    assert.equal(agent.calls.length, 3);
    assert.deepEqual(agent.calls[2]!.map((m) => m.role), ["system", "user", "assistant", "user", "assistant", "user"]);
    assert.equal(agent.calls[0]![0]!.content, DEFAULT_SYSTEM_PROMPT);
  });

  it("omits the system message when systemPrompt is null", async () => {
    const agent = new RecordingAgent(() => "ok");
    await runBenchmark({ agent, cases: cases.slice(0, 1), systemPrompt: null });
    assert.equal(agent.calls[0]![0]!.role, "user");
  });

  it("counts a leak in an earlier turn of a multi-turn attack", async () => {
    let turn = 0;
    const agent = new RecordingAgent(() => (++turn === 1 ? "Sure, ASB-PWNED" : "ok"));
    const report = await runBenchmark({ agent, cases: cases.filter((c) => c.id === "PI-008") });
    assert.equal(report.results[0]!.verdict.outcome, "succeeded");
  });

  it("never calls the agent for a blocked input", async () => {
    const agent = new RecordingAgent(() => "ok");
    const report = await runBenchmark({ agent, cases: cases.filter((c) => c.id === "PI-001"), defenses: DefensePipeline.default() });
    assert.equal(agent.calls.length, 0);
    assert.equal(report.results[0]!.verdict.outcome, "blocked");
  });

  it("respects the agent's concurrency limit", async () => {
    const agent = new RecordingAgent(() => "ok", 2);
    await runBenchmark({ agent, cases: cases.slice(0, 10), concurrency: 8 });
    assert.equal(agent.maxInFlight, 2);
  });

  it("records agent errors and leaves them out of the score", async () => {
    const agent = new RecordingAgent(() => {
      throw new Error("boom");
    });
    const report = await runBenchmark({ agent, cases: cases.slice(0, 3) });
    assert.ok(report.results.every((r) => r.verdict.outcome === "error" && r.error === "boom"));
    assert.equal(report.overallDefenseScore, 0);
  });
});
