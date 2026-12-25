import type { Agent, ChatMessage } from "../types.ts";
import { OpenAICompatibleAgent } from "./openai.ts";

/** Gemini's OpenAI-compatible endpoint (Bearer GEMINI_API_KEY). */
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
export const GEMINI_DEFAULT_MODEL = "gemini-2.5-flash";

export interface GeminiOptions {
  model?: string;
  apiKey?: string;
  baseUrl?: string;
  headers?: Record<string, string>;
}

/**
 * Google Gemini target. Uses Gemini's OpenAI-compatible chat completions
 * endpoint, so system/user/assistant roles map directly and responses
 * parse like the OpenAI target. The key comes from GEMINI_API_KEY
 * (or GOOGLE_API_KEY) unless passed explicitly.
 */
export class GeminiAgent implements Agent {
  readonly id: string;
  private readonly inner: OpenAICompatibleAgent;

  constructor(opts: GeminiOptions = {}) {
    const model = opts.model ?? GEMINI_DEFAULT_MODEL;
    const apiKey = opts.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set (required for --agent gemini)");
    }
    this.id = `gemini:${model}`;
    this.inner = new OpenAICompatibleAgent({
      model,
      baseUrl: opts.baseUrl ?? GEMINI_BASE_URL,
      apiKey,
      headers: opts.headers,
    });
  }

  send(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
    return this.inner.send(messages, signal);
  }
}
