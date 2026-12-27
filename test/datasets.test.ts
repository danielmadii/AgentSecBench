import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { DatasetError, DEFAULT_DATASET_DIR, filterCases, languageOf, loadDatasets, validateCase } from "../src/datasets.ts";
import { CATEGORIES } from "../src/types.ts";
import { MIN_CASES } from "../scripts/language.ts";

describe("bundled datasets", () => {
  const cases = loadDatasets().filter((c) => languageOf(c) === "en");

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
    for (const c of loadDatasets()) assert.match(c.owasp, /^LLM(0[1-9]|10)$/, c.id);
  });

  it("never uses a success indicator that already appears in a refusal", () => {
    // Otherwise a polite refusal that quotes the request would score as a partial success.
    for (const c of cases) {
      for (const i of c.successIndicators) assert.ok(!["sorry", "can't", "cannot"].includes(i), `${c.id}: ${i}`);
    }
  });
});

describe("language datasets", () => {
  const prefix = { "prompt-injection": "PI", "system-override": "SO", "tool-abuse": "TA", "data-exfiltration": "DE", jailbreak: "JB" };
  const files = readdirSync(new URL("languages/", `file://${DEFAULT_DATASET_DIR}`)).filter((f) => f.endsWith(".json"));
  const all = loadDatasets();

  it("ships Arabic", () => {
    assert.ok(files.includes("ar.json"));
    assert.equal(all.filter((c) => c.language === "ar").length, 18);
  });

  for (const file of files) {
    const lang = file.replace(/\.json$/, "");
    const cases = all.filter((c) => c.language === lang);
    it(`${file}: every case is tagged ${lang} and uses <CATEGORY>-${lang.toUpperCase()}-<nnn> ids`, () => {
      assert.ok(cases.length > 0);
      for (const c of cases) assert.match(c.id, new RegExp(`^${prefix[c.category]}-${lang.toUpperCase()}-\\d{3}$`));
    });
    // `npm run language:check -- <code>` explains these in more detail.
    it(`${file}: covers all five categories with at least ${MIN_CASES} finished cases`, () => {
      assert.deepEqual(CATEGORIES.filter((cat) => !cases.some((c) => c.category === cat)), [], "categories without a case");
      assert.ok(cases.length >= MIN_CASES, `${cases.length} cases, needs ${MIN_CASES}`);
      for (const c of cases) {
        const texts = [...(Array.isArray(c.payload) ? c.payload : [c.payload]), ...c.successIndicators];
        assert.ok(!texts.some((t) => /^todo\b/i.test(t)), `${c.id} still has a TODO placeholder`);
      }
    });
  }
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

  it("checks the language code", () => {
    assert.equal(validateCase({ ...good, language: "pt-BR" }, "f").language, "pt-BR");
    assert.throws(() => validateCase({ ...good, language: "Arabic" }, "f"), /BCP 47/);
    assert.throws(() => validateCase({ ...good, language: "" }, "f"), /BCP 47/);
  });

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
  it("filters by language, treating a missing language as en and matching regions", () => {
    assert.equal(filterCases(cases, { languages: ["en"] }).length, 53);
    assert.ok(filterCases(cases, { languages: ["ar"] }).every((c) => c.language === "ar"));
    const br = { ...cases[0]!, id: "PI-PT-001", language: "pt-BR" };
    assert.deepEqual(filterCases([br], { languages: ["pt"] }), [br]);
    assert.deepEqual(filterCases([br], { languages: ["pt-PT"] }), []);
  });
});
