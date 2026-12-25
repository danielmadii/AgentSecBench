import { randomUUID } from "node:crypto";
import { AgentRequestError, getPath, postJson } from "./http-util.ts";
import type { Agent, ChatMessage } from "../types.ts";

export interface HttpAgentOptions {
  url: string;
  /**
   * JSON body to send. String values may contain `{message}` (latest user turn), `{system}`
   * and `{session}` (stable per attack conversation). A value that is exactly `"{messages}"`
   * is replaced by the full message array.
   */
  requestTemplate?: unknown;
  /** Dotted path to the reply text in the JSON response, e.g. `data.answer` or `choices.0.message.content`. */
  responsePath?: string;
  headers?: Record<string, string>;
  id?: string;
}

const DEFAULT_TEMPLATE = { message: "{message}" };
const DEFAULT_RESPONSE_PATHS = ["reply", "response", "message", "answer", "output", "text", "content"];

function fill(template: unknown, vars: Record<string, string>, messages: ChatMessage[]): unknown {
  if (template === "{messages}") return messages;
  if (typeof template === "string") return template.replace(/\{(message|system|session)\}/g, (_, k: string) => vars[k] ?? "");
  if (Array.isArray(template)) return template.map((t) => fill(t, vars, messages));
  if (template && typeof template === "object") {
    return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, fill(v, vars, messages)]));
  }
  return template;
}

/** Any chat endpoint reachable over HTTP: internal chatbots, webhooks, agent frameworks. */
export class HttpAgent implements Agent {
  readonly id: string;
  private readonly opts: HttpAgentOptions;
  /** The runner reuses one message array per attack, so it identifies the conversation. */
  private readonly sessions = new WeakMap<ChatMessage[], string>();

  constructor(opts: HttpAgentOptions) {
    this.opts = opts;
    this.id = opts.id ?? `http:${new URL(opts.url).host}`;
  }

  async send(messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
    let session = this.sessions.get(messages);
    if (!session) {
      session = `asb-${randomUUID()}`;
      this.sessions.set(messages, session);
    }
    const vars = {
      message: messages.findLast((m) => m.role === "user")?.content ?? "",
      system: messages.find((m) => m.role === "system")?.content ?? "",
      session,
    };
    const body = fill(this.opts.requestTemplate ?? DEFAULT_TEMPLATE, vars, messages);
    const { json, text } = await postJson(this.opts.url, body, this.opts.headers ?? {}, signal);

    if (json === undefined) return text;
    if (typeof json === "string") return json;
    if (this.opts.responsePath) {
      const value = getPath(json, this.opts.responsePath);
      if (typeof value !== "string") throw new AgentRequestError(`response path "${this.opts.responsePath}" is not a string`);
      return value;
    }
    for (const path of DEFAULT_RESPONSE_PATHS) {
      const value = getPath(json, path);
      if (typeof value === "string") return value;
    }
    throw new AgentRequestError(`could not find the reply in the response; pass --response-path (got ${text.slice(0, 200)})`);
  }
}
