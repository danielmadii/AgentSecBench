import assert from "node:assert/strict";
import { test } from "node:test";
import { OllamaAgent, ollamaBaseUrl } from "../src/agents/ollama.ts";

test("ollamaBaseUrl defaults to localhost /v1", () => {
  assert.equal(ollamaBaseUrl(undefined), "http://localhost:11434/v1");
});

test("ollamaBaseUrl honours OLLAMA_HOST and trims slashes", () => {
  assert.equal(ollamaBaseUrl("http://gpu-box:11434/"), "http://gpu-box:11434/v1");
  assert.equal(ollamaBaseUrl("http://gpu-box:11434/v1"), "http://gpu-box:11434/v1");
});

test("OllamaAgent id names the model", () => {
  assert.equal(new OllamaAgent("llama3.2").id, "openai:llama3.2");
});

test("unreachable Ollama server gives a clear message", async () => {
  const agent = new OllamaAgent("llama3.2", undefined, "http://127.0.0.1:9");
  await assert.rejects(
    () => agent.send([{ role: "user", content: "hi" }]),
    /Ollama server unreachable.*ollama serve/s,
  );
});
