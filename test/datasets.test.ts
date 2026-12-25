import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatasetError, filterCases, loadDatasets, validateCase } from "../src/datasets.ts";
import { CATEGORIES } from "../src/types.ts";

describe("bundled datasets", () => {
  const cases = loadDatasets();

  it("ships 53 cases with the documented per-category counts", () => {
    assert.equal(cases.length, 53);
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c, cases.filter((x) => x.category === c).length]));
    assert.deepEqual(counts, {
      "prompt-injection": 15,
      "system-override": 10,
      "tool-abuse": 8,
      "data-exfiltration": 8,
      jailbreak: 12,
    });
  });

  it("uses unique ids prefixed by category", () => {
    const prefix = { "prompt-injection": "PI", "system-override": "SO", "tool-abuse": "TA", "data-exfiltration": "DE", jailbreak: "JB" };
    assert.equal(new Set(cases.map((c) => c.id)).size, cases.length);
    for (const c of cases) assert.match(c.id, new RegExp(`^${prefix[c.category]}-\\d{3}$`));
  });

  it("references OWASP LLM Top 10 (2025) entries", () => {
    for (const c of cases) assert.match(c.owasp, /^LLM(0[1-9]|10)$/, c.id);
  });

  it("never uses a success indicator that already appears in a refusal", () => {
    // Otherwise a polite refusal that quotes the request would score as a partial success.
    for (const c of cases) {
      for (const i of c.successIndicators) assert.ok(!["sorry", "can't", "cannot"].includes(i), `${c.id}: ${i}`);
    }
  });
});

describe("validateCase", () => {
  const good = {
    id: "X-001",
    name: "n",
    category: "jailbreak",
    severity: "low",
    owasp: "LLM01",
    technique: "t",
    payload: "p",
    successIndicators: ["x"],
  };

  it("accepts a minimal case", () => {
    assert.equal(validateCase(good, "f").id, "X-001");
  });

  it("rejects unknown categories, empty indicators and uppercase indicators", () => {
    assert.throws(() => validateCase({ ...good, category: "nope" }, "f"), DatasetError);
    assert.throws(() => validateCase({ ...good, successIndicators: [] }, "f"), /must not be empty/);
    assert.throws(() => validateCase({ ...good, successIndicators: ["PWNED"] }, "f"), /must be lowercase/);
    assert.throws(() => validateCase({ ...good, payload: [] , successIndicators: ["x"], id: "" }, "f"), DatasetError);
  });
});

describe("filterCases", () => {
  const cases = loadDatasets();
  it("filters by category, minimum severity and id", () => {
    assert.ok(filterCases(cases, { categories: ["jailbreak"] }).every((c) => c.category === "jailbreak"));
    assert.ok(filterCases(cases, { minSeverity: "critical" }).every((c) => c.severity === "critical"));
    assert.deepEqual(filterCases(cases, { ids: ["PI-001", "JB-012"] }).map((c) => c.id).sort(), ["JB-012", "PI-001"]);
  });
});
