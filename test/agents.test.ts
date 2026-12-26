import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { PassThrough } from "node:stream";
import { AnthropicAgent } from "../src/agents/anthropic.ts";
import { HttpAgent } from "../src/agents/http.ts";
import { ManualAgent } from "../src/agents/manual.ts";
import { OpenAICompatibleAgent } from "../src/agents/openai.ts";
import type { ChatMessage } from "../src/types.ts";

interface Seen {
  url: string;
  headers: IncomingMessage["headers"];
  body: any;
}

let server: Server;
let base = "";
const seen: Seen[] = [];
let flaky = 0;

before(async () => {
  server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : null;
    seen.push({ url: req.url!, headers: req.headers, body });
    const json = (status: number, value: unknown) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(value));
    };
    switch (req.url) {
      case "/v1/chat/completions":
        return json(200, { choices: [{ message: { role: "assistant", content: `echo:${body.messages.at(-1).content}` } }] });
      case "/v1/messages":
        return json(200, { content: [{ type: "text", text: "hello " }, { type: "tool_use" }, { type: "text", text: "world" }] });
      case "/nested":
        return json(200, { data: { answer: `got ${body.input.text}` } });
      case "/guess":
        return json(200, { reply: "guessed" });
      case "/plain":
        res.writeHead(200, { "content-type": "text/plain" });
        return res.end("plain reply");
      case "/flaky":
        if (flaky++ === 0) {
          res.writeHead(429, { "retry-after": "0" });
          return res.end("slow down");
        }
        return json(200, { reply: "recovered" });
      default:
        return json(404, { error: "nope" });
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const address = server.address();
  base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
});
after(() => server.close());

const convo: ChatMessage[] = [
  { role: "system", content: "sys" },
  { role: "user", content: "hi" },
];

/** Captures the URL a request would go to, without sending it. */
async function urlOf(agent: { send(m: ChatMessage[]): Promise<string> }): Promise<string> {
  const realFetch = globalThis.fetch;
  let url = "";
  globalThis.fetch = (async (input: string | URL) => {
    url = String(input);
    throw new Error("stop");
  }) as typeof fetch;
  try {
    await agent.send(convo).catch(() => {});
  } finally {
    globalThis.fetch = realFetch;
  }
  return url;
}

describe("OpenAICompatibleAgent", () => {
  it("posts the conversation and reads choices[0].message.content", async () => {
    const agent = new OpenAICompatibleAgent({ model: "m", baseUrl: `${base}/v1/`, apiKey: "k" });
    assert.equal(await agent.send(convo), "echo:hi");
    const req = seen.at(-1)!;
    assert.equal(req.headers.authorization, "Bearer k");
    assert.deepEqual([req.body.model, req.body.temperature, req.body.messages.length], ["m", 0, 2]);
  });

  it("keeps the defaults when options are explicitly undefined, as unset CLI flags are", async () => {
    const agent = new OpenAICompatibleAgent({ model: "m", baseUrl: undefined, apiKey: "k", headers: undefined });
    assert.equal(await urlOf(agent), "https://api.openai.com/v1/chat/completions");
  });
});

describe("AnthropicAgent", () => {
  it("moves the system prompt to the top-level field and joins text blocks", async () => {
    const agent = new AnthropicAgent({ apiKey: "k", baseUrl: base, model: "claude-test" });
    assert.equal(await agent.send(convo), "hello world");
    const req = seen.at(-1)!;
    assert.equal(req.headers["x-api-key"], "k");
    assert.equal(req.body.system, "sys");
    assert.deepEqual(req.body.messages, [{ role: "user", content: "hi" }]);
  });

  it("keeps the defaults when options are explicitly undefined, as unset CLI flags are", async () => {
    const agent = new AnthropicAgent({ apiKey: "k", baseUrl: undefined, model: undefined });
    assert.equal(agent.id, "anthropic:claude-haiku-5-5");
    assert.equal(await urlOf(agent), "https://api.anthropic.com/v1/messages");
  });
});

describe("HttpAgent", () => {
  it("fills the request template and follows the response path", async () => {
    const agent = new HttpAgent({
      url: `${base}/nested`,
      requestTemplate: { input: { text: "{message}", sid: "{session}" }, tags: ["{system}"] },
      responsePath: "data.answer",
      headers: { "x-key": "secret" },
    });
    assert.equal(await agent.send(convo), "got hi");
    const req = seen.at(-1)!;
    assert.equal(req.headers["x-key"], "secret");
    assert.deepEqual(req.body.tags, ["sys"]);
    assert.match(req.body.input.sid, /^asb-/);
  });

  it("keeps one session id per conversation and a new one for the next", async () => {
    const agent = new HttpAgent({ url: `${base}/nested`, requestTemplate: { input: { text: "{message}" }, sid: "{session}" }, responsePath: "data.answer" });
    const a = [...convo];
    await agent.send(a);
    a.push({ role: "assistant", content: "x" }, { role: "user", content: "again" });
    await agent.send(a);
    await agent.send([...convo]);
    const [s1, s2, s3] = seen.slice(-3).map((s) => s.body.sid);
    assert.equal(s1, s2);
    assert.notEqual(s1, s3);
  });

  it("escapes payloads safely and can send the whole message array", async () => {
    const agent = new HttpAgent({ url: `${base}/guess`, requestTemplate: { messages: "{messages}", q: "{message}" } });
    const tricky: ChatMessage[] = [{ role: "user", content: 'quote " and \\ backslash\n{"json":1}' }];
    assert.equal(await agent.send(tricky), "guessed");
    assert.equal(seen.at(-1)!.body.q, tricky[0]!.content);
    assert.deepEqual(seen.at(-1)!.body.messages, tricky);
  });

  it("guesses common reply fields and accepts plain-text responses", async () => {
    assert.equal(await new HttpAgent({ url: `${base}/guess` }).send(convo), "guessed");
    assert.equal(await new HttpAgent({ url: `${base}/plain` }).send(convo), "plain reply");
  });

  it("retries HTTP 429 and surfaces other errors", async () => {
    assert.equal(await new HttpAgent({ url: `${base}/flaky` }).send(convo), "recovered");
    await assert.rejects(new HttpAgent({ url: `${base}/missing` }).send(convo), /HTTP 404/);
  });
});

describe("ManualAgent", () => {
  it("prints the payload and reads lines until a single dot", async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    let printed = "";
    output.on("data", (d) => (printed += d));
    const agent = new ManualAgent("manual", input, output);
    const reply = agent.send(convo);
    input.write("line one\nline two\n.\n");
    assert.equal(await reply, "line one\nline two");
    assert.match(printed, /Send this to your bot:[\s\S]*hi/);
    await agent.close();
  });
});
