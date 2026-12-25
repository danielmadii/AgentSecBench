import type { ChatMessage } from "../types.ts";
import { OpenAICompatibleAgent } from "./openai.ts";

/**
 * Ollama serves an OpenAI-compatible API at $OLLAMA_HOST/v1
 * (default http://localhost:11434/v1) and ignores the API key,
 * so a placeholder is sent.
 */
export function ollamaBaseUrl(host: string | undefined = process.env.OLLAMA_HOST): string {
  const base = (host ?? "http://localhost:11434").replace(/\/+$/, "");
  return base.endsWith("/v1") ? base : `${base}/v1`;
}

export class OllamaAgent extends OpenAICompatibleAgent {
  private readonly ollamaModel: string;
  private readonly ollamaUrl: string;

  constructor(model: string, headers?: Record<string, string>, host?: string) {
    const baseUrl = ollamaBaseUrl(host);
    super({ model, baseUrl, apiKey: "ollama", headers });
    this.ollamaModel = model;
    this.ollamaUrl = baseUrl;
    this.id = `ollama:${model}`;
  }

  override async send(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
    try {
      return await super.send(messages, signal);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      throw new Error(
        `Ollama server unreachable at ${this.ollamaUrl} — is \`ollama serve\` running and the model pulled (\`ollama pull ${this.ollamaModel}\`)? (${detail})`,
      );
    }
  }
}
