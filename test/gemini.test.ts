import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { GEMINI_BASE_URL, GeminiAgent } from "../src/agents/gemini.ts";

test("GeminiAgent id and default base URL", () => {
  assert.equal(GEMINI_BASE_URL, "https://generativelanguage.googleapis.com/v1beta/openai");
  assert.equal(new GeminiAgent({ apiKey: "test" }).id, "gemini:gemini-2.5-flash");
  assert.equal(new GeminiAgent({ apiKey: "test", model: "gemini-2.5-pro" }).id, "gemini:gemini-2.5-pro");
});

test("GeminiAgent requires a key", () => {
  const saved = process.env.GEMINI_API_KEY;
  const savedGoogle = process.env.GOOGLE_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  try {
    assert.throws(() => new GeminiAgent(), /GEMINI_API_KEY is not set/);
  } finally {
    if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
    if (savedGoogle !== undefined) process.env.GOOGLE_API_KEY = savedGoogle;
  }
});

test("GeminiAgent sends chat completions with Bearer key", async () => {
  let seen: { url?: string; auth?: string; body?: string } = {};
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      seen = { url: req.url, auth: req.headers.authorization, body };
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ choices: [{ message: { content: "hello from gemini" } }] }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const agent = new GeminiAgent({
      apiKey: "test-key",
      baseUrl: `http://127.0.0.1:${address.port}`,
    });
    const reply = await agent.send([
      { role: "system", content: "be brief" },
      { role: "user", content: "hi" },
    ]);
    assert.equal(reply, "hello from gemini");
    assert.equal(seen.url, "/chat/completions");
    assert.equal(seen.auth, "Bearer test-key");
    assert.match(seen.body ?? "", /gemini-2\.5-flash/);
    assert.match(seen.body ?? "", /"role":"system"/);
  } finally {
    server.close();
  }
});
