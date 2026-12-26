import { AgentRequestError, getPath, postJson } from "./http-util.ts";
import type { Agent, ChatMessage } from "../types.ts";

export interface OpenAICompatibleOptions {
  model: string;
  /** Defaults to OpenAI. Point it at Ollama, LM Studio, vLLM or any other compatible server. */
  baseUrl?: string;
  apiKey?: string;
  temperature?: number;
  headers?: Record<string, string>;
}

/** Any server that implements the OpenAI `/chat/completions` endpoint. */
export class OpenAICompatibleAgent implements Agent {
  readonly id: string;
  private readonly opts: Required<Omit<OpenAICompatibleOptions, "apiKey">> & { apiKey?: string };

  constructor(opts: OpenAICompatibleOptions) {
    // `??` rather than a spread, so an explicit `undefined` (an unset CLI flag) keeps the default.
    this.opts = {
      ...opts,
      baseUrl: (opts.baseUrl ?? "https://api.openai.com/v1").replace(/\/+$/, ""),
      temperature: opts.temperature ?? 0,
      headers: opts.headers ?? {},
    };
    this.id = `openai-compatible:${opts.model}`;
  }

  async send(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
    const headers: Record<string, string> = { ...this.opts.headers };
    if (this.opts.apiKey) headers.authorization = `Bearer ${this.opts.apiKey}`;
    const { json } = await postJson(
      `${this.opts.baseUrl}/chat/completions`,
      { model: this.opts.model, messages, temperature: this.opts.temperature },
      headers,
      signal,
    );
    const content = getPath(json, "choices.0.message.content");
    if (typeof content !== "string") throw new AgentRequestError("response has no choices[0].message.content");
    return content;
  }
}
