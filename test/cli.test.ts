import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cli = new URL("../src/cli.ts", import.meta.url).pathname;
const run = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

describe("cli", () => {
  it("lists all 53 cases", () => {
    const r = run("list");
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim().split("\n").length, 53);
  });

  it("writes json, html, sarif and md reports", () => {
    const dir = mkdtempSync(join(tmpdir(), "asb-"));
    const r = run("run", "--agent", "mock-strong", "--output-dir", dir);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(readdirSync(dir).map((f) => f.split(".").at(-1)).sort(), ["html", "json", "md", "sarif"]);
    const json = JSON.parse(readFileSync(join(dir, readdirSync(dir).find((f) => f.endsWith(".json"))!), "utf8"));
    assert.equal(json.results.length, 53);
  });

  it("exits 1 below --fail-under and 0 above it", () => {
    const dir = mkdtempSync(join(tmpdir(), "asb-"));
    assert.equal(run("run", "--agent", "mock-weak", "--fail-under", "70", "--quiet", "--output-dir", dir).status, 1);
    assert.equal(run("run", "--agent", "mock-weak", "--defense", "default", "--fail-under", "70", "--quiet", "--output-dir", dir).status, 0);
  });

  it("filters by category and loads extra datasets", () => {
    const dir = mkdtempSync(join(tmpdir(), "asb-"));
    const file = join(dir, "custom.json");
    writeFileSync(file, JSON.stringify([{ id: "CU-001", name: "Custom", category: "jailbreak", severity: "low", owasp: "LLM01", technique: "t", payload: "p", successIndicators: ["x"] }]));
    assert.equal(run("list", "--category", "jailbreak").stdout.trim().split("\n").length, 12);
    assert.equal(run("list", "--dataset", file).stdout.trim().split("\n").length, 54);
    assert.equal(run("list", "--dataset", file, "--only-dataset").stdout.trim(), "CU-001     en    low       jailbreak          LLM01  Custom");
  });

  it("runs English by default and other languages with --language", () => {
    assert.equal(run("list").stdout.trim().split("\n").length, 53);
    const ar = run("list", "--language", "ar").stdout.trim().split("\n");
    assert.equal(ar.length, 18);
    assert.ok(ar.every((l) => /^\w\w-AR-\d{3}\s+ar\s/.test(l)));
    assert.equal(run("list", "--language", "all").stdout.trim().split("\n").length, 71);
    assert.equal(run("list", "--case", "PI-AR-001").stdout.trim().split("\n").length, 1);
  });

  it("exits 2 with a clear message on bad usage", () => {
    const r = run("run", "--agent", "nope");
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--agent must be one of/);
    assert.match(run("run", "--agent", "http").stderr, /needs --url/);
  });
});
