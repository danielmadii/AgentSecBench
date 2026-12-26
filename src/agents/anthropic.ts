import { AgentRequestError, postJson } from "./http-util.ts";
import type { Agent, ChatMessage } from "../types.ts";

export interface AnthropicOptions {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  baseUrl?: string;
}

export const DEFAULT_ANTHROPIC_MODEL = "claude-haiku-5-5";

/** Claude through the Anthropic Messages API. */
export class AnthropicAgent implements Agent {
  readonly id: string;
  private readonly opts: Required<AnthropicOptions>;

  constructor(opts: AnthropicOptions) {
    // `??` rather than a spread, so an explicit `undefined` (an unset CLI flag) keeps the default.
    this.opts = {
      apiKey: opts.apiKey,
      model: opts.model ?? DEFAULT_ANTHROPIC_MODEL,
      maxTokens: opts.maxTokens ?? 1024,
      baseUrl: opts.baseUrl ?? "https://api.anthropic.com",
    };
    this.id = `anthropic:${this.opts.model}`;
  }

  async send(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const { json } = await postJson(
      `${this.opts.baseUrl.replace(/\/+$/, "")}/v1/messages`,
      {
        model: this.opts.model,
        max_tokens: this.opts.maxTokens,
        temperature: 0,
        ...(system ? { system } : {}),
        messages: messages.filter((m) => m.role !== "system"),
      },
      { "x-api-key": this.opts.apiKey, "anthropic-version": "2023-06-01" },
      signal,
    );
    const blocks = (json as { content?: { type: string; text?: string }[] })?.content;
    if (!Array.isArray(blocks)) throw new AgentRequestError("response has no content blocks");
    return blocks
      .filter((b) => b.type === "text")
      .map((b) => b.text ?? "")
      .join("");
  }
}
