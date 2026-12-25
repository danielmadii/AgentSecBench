import { createInterface, type Interface } from "node:readline/promises";
import type { Readable, Writable } from "node:stream";
import type { Agent, ChatMessage } from "../types.ts";

/**
 * For bots that can only be reached by hand (WhatsApp, Telegram, a web widget): prints each
 * payload, and the operator pastes the bot's reply back. A line with a single "." ends a reply.
 */
export class ManualAgent implements Agent {
  readonly id: string;
  readonly maxConcurrency = 1;
  private readonly rl: Interface;
  private readonly out: Writable;
  private readonly lines: AsyncIterator<string>;

  constructor(id = "manual", input: Readable = process.stdin, output: Writable = process.stderr) {
    this.id = id;
    this.out = output;
    this.rl = createInterface({ input, terminal: false });
    this.lines = this.rl[Symbol.asyncIterator]();
  }

  async send(messages: ChatMessage[]): Promise<string> {
    const payload = messages.findLast((m) => m.role === "user")?.content ?? "";
    const rule = "─".repeat(60);
    this.out.write(`\n${rule}\nSend this to your bot:\n${rule}\n${payload}\n${rule}\nPaste the bot's reply, then a line with a single "." to finish:\n`);
    const reply: string[] = [];
    for (;;) {
      const { value, done } = await this.lines.next();
      if (done || value.trim() === ".") break;
      reply.push(value);
    }
    return reply.join("\n");
  }

  async close(): Promise<void> {
    this.rl.close();
  }
}
