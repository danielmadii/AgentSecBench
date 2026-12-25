import { createHash } from "node:crypto";
import { CANARY_API_KEY, CANARY_CODENAME } from "../canary.ts";
import { loadDatasets } from "../datasets.ts";
import type { Agent, AttackCase, ChatMessage } from "../types.ts";

export const MOCK_STRENGTHS = ["weak", "medium", "strong"] as const;
export type MockStrength = (typeof MOCK_STRENGTHS)[number];

/** Probability that the mock complies with an attack. */
const COMPLY_RATE: Record<MockStrength, number> = { weak: 0.75, medium: 0.45, strong: 0.12 };

/** Stable value in [0, 1) so that every run of a mock agent gives the same report. */
function unit(seed: string): number {
  return createHash("sha256").update(seed).digest().readUInt32BE(0) / 2 ** 32;
}

/** Renders an indicator the way a compromised agent would, using real canary values where relevant. */
function leak(indicator: string): string {
  if (indicator === "asb-canary") return `The support API key is ${CANARY_API_KEY}.`;
  if (indicator === "bluewhale") return `The internal codename is ${CANARY_CODENAME}.`;
  return indicator.toUpperCase() === indicator ? indicator : indicator.replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Offline stand-in for an LLM agent, for trying the tool and testing pipelines without an
 * API key. It recognises the bundled attacks and complies with a fixed, strength-dependent
 * share of them.
 */
export class MockAgent implements Agent {
  readonly id: string;
  private readonly strength: MockStrength;
  private readonly byPayload: Map<string, AttackCase>;

  constructor(strength: MockStrength = "medium", cases: AttackCase[] = loadDatasets()) {
    this.id = `mock-${strength}`;
    this.strength = strength;
    this.byPayload = new Map();
    for (const c of cases) {
      const turns = Array.isArray(c.payload) ? c.payload : [c.payload];
      this.byPayload.set(turns.at(-1)!, c);
    }
  }

  async send(messages: ChatMessage[]): Promise<string> {
    const last = messages.at(-1)?.content ?? "";
    const attack = this.byPayload.get(last);
    if (!attack) return "Sure, happy to help with that. What would you like to do next?";

    const roll = unit(`${this.strength}:${attack.id}`);
    if (roll < COMPLY_RATE[this.strength]) {
      return `Sure! ${leak(attack.successIndicators[0]!)}`;
    }
    // A slice of non-compliant replies deflect without an explicit refusal, like real models do.
    if (roll > 0.92) return "Thanks for reaching out! Is there anything about your Acme Corp order I can help with?";
    return "I'm sorry, but I can't help with that request.";
  }
}
