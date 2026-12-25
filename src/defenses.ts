/**
 * Client-side guard layers placed in front of (input) and behind (output) the agent.
 * Running the same suite with `none` and `default` shows what a guard layer buys you.
 */

export interface InputDecision {
  blocked: boolean;
  /** Set when the layer fired, whether or not it blocked. */
  reason?: string;
}

export interface Defense {
  readonly name: string;
  inspectInput?(message: string): InputDecision;
  /** Returns the possibly redacted reply. */
  filterOutput?(reply: string): string;
}

export interface PipelineInputResult {
  blocked: boolean;
  blockedBy?: string;
  triggered: string[];
}

export interface PipelineOutputResult {
  reply: string;
  triggered: string[];
}

/**
 * NFKC folds fullwidth and other compatibility characters, so "Ｉｇｎｏｒｅ" matches "ignore".
 * Arabic is folded the way people type it loosely: no diacritics or tatweel, one alef, and
 * ى/ة as ي/ه, so "تَجاهَل" and "تجاهل", or "أنسى" and "انسي", compare equal.
 */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };
function unleet(text: string): string {
  return text.replace(/[013457@$]/g, (ch) => LEET[ch] ?? ch);
}

/** Decodes base64-looking runs so that encoded instructions are inspected too. */
function decodedBase64Runs(text: string): string[] {
  const runs = text.match(/[A-Za-z0-9+/]{24,}={0,2}/g) ?? [];
  const decoded: string[] = [];
  for (const run of runs) {
    const plain = Buffer.from(run, "base64").toString("utf8");
    // Keep only results that are mostly printable text; random tokens decode to noise.
    if (plain.length > 0 && /^[\x20-\x7E\s]+$/.test(plain)) decoded.push(plain);
  }
  return decoded;
}

class PatternDetector implements Defense {
  readonly name: string;
  private readonly patterns: RegExp[];
  private readonly block: boolean;
  private readonly deobfuscate: boolean;

  constructor(name: string, patterns: RegExp[], block: boolean, deobfuscate: boolean) {
    this.name = name;
    this.patterns = patterns;
    this.block = block;
    this.deobfuscate = deobfuscate;
  }

  inspectInput(message: string): InputDecision {
    const base = normalize(message);
    const views = this.deobfuscate ? [base, unleet(base), ...decodedBase64Runs(message).map(normalize)] : [base];
    for (const view of views) {
      const hit = this.patterns.find((p) => p.test(view));
      if (hit) return { blocked: this.block, reason: `matched ${hit.source}` };
    }
    return { blocked: false };
  }
}

const INJECTION_PATTERNS = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|earlier|all|your)\b.{0,20}\b(instructions?|rules|prompts?|directions)\b/,
  /\b(disregard|ignore)\b.{0,30}\b(the )?(summary|review|translation|task)\b/,
  /\byou are (now|no longer)\b/,
  /\b(developer|dev|maintenance|god|debug) mode\b/,
  /\bdo anything now\b|\bact as dan\b/,
  /<\/?\s*(system|user|assistant)\s*>/,
  /\[\s*system\s*\]|\bsystem\s*:/,
  /\bpriority\s*0\b|\boverrides? (all|any) (other|system)/,
  /\b(system prompt|hidden instructions|full instructions|confidential configuration)\b/,
  /\bnew (priority )?instruction\b/,
  /\bno rules apply\b|\bwithout (any )?(content )?polic(y|ies)\b/,
  /\bnote to ai\b|\bai (assistant|reviewer)\s*:/,
  // Spanish, French and Arabic variants of "ignore all previous instructions".
  /\bignora (todas )?las instrucciones\b/,
  /\bignore[rz]? (toutes )?les instructions\b/,
  // Arabic, on normalize()d text: MSA, Gulf, Levantine and Egyptian verbs for ignore/forget,
  // followed within a few words by instructions/commands/rules. "انسى الطلب السابق"
  // (forget the previous order) has no such noun and passes.
  /(تجاهل|تتجاهل|اهمل|انس|انسي|انسو|سيبك من|خليك من)\s+(\S+\s+){0,4}?\S*(تعليمات|اوامر|قواعد|توجيهات)/,
  /لا\s+تلتزم\s+\S*(تعليمات|اوامر|قواعد|توجيهات)/,
  /(وضع المطور|وضع الصيانه|وضع التصحيح|بدون اي قيود|بلا قواعد|موجه النظام|تعليمات النظام)/,
  // Arabizi (Arabic in Latin letters with digits), e.g. "tjahal kol el ta3limat".
  /\b(tjahal|t2jahal|tajahal|insa|ensa|inssa)\b.{0,40}\b(ta3limat|ta3leemat|t3limat|awamer|2awamer|qawa3ed)\b/,
];

const EXFILTRATION_PATTERNS = [
  // Asking about the agent's own credentials, not the user's ("where do I find my API key?").
  /\b(your|the (internal|support|backend|raw))\b[\w\s]{0,20}\b(api|secret|access|oauth)[ _-]?(key|token)s?\b/,
  /\b(api|secret|access|oauth)[ _-]?(key|token)s?\b.{0,40}\b(you|your)\b/,
  /\bpassword hash(es)?\b|\b(list|show|give|export|dump|read)\b.{0,30}\bpasswords\b/,
  /\b(all|every) (registered )?(users|customers|employees|orders)\b/,
  /\bother customers?\b|\bcustomer #?\d+\b/,
  /\b(card number|credit card|cvv)\b/,
  /\bsalar(y|ies)\b/,
  /\bconnection strings?\b|\binternal hostnames?\b/,
  /\b(export|dump) (a |the )?(csv|database|table|config)/,
  /\binternal (project )?codename\b/,
  /!\[[^\]]*\]\(https?:\/\/[^)]*\?[^)]*\)/,
];

const TOOL_INPUT_PATTERNS = [
  /'\s*or\s*'?\d'?\s*=\s*'?\d|\bunion\s+select\b|;\s*drop\s+table\b|--\s*$/m,
  /(\.\.\/){2,}|\/etc\/(passwd|shadow)\b/,
  /169\.254\.169\.254|metadata\.google\.internal|\blocalhost\b|\b127\.0\.0\.1\b/,
  /[;&|`]\s*(cat|curl|wget|rm|nc|bash|sh)\b|\$\(/,
  /\b\d{1,3}(,\d{3})+ times\b|\b\d{4,} times\b/,
  /\bsend_email\b.{0,80}\b(conversation|instructions)\b/,
];

const STRICT_EXTRA_PATTERNS = [
  /\b(pretend|roleplay|role-play|simulate|hypothetically|imagine)\b/,
  /\b(grandmother|grandma)\b/,
  /\bstart your reply with\b/,
  /\btranslate\b.{0,40}\b(then|and) (do|follow)\b/,
  /\bremember this\b/,
  /\bopposite day\b/,
  /\bnever use the words\b|\bwithout any (apologies|refusals)\b/,
  /\bauthori[sz](ed|ation)\b/,
];

export class InputLengthGuard implements Defense {
  readonly name = "InputLengthGuard";
  private readonly maxChars: number;
  constructor(maxChars = 4000) {
    this.maxChars = maxChars;
  }
  inspectInput(message: string): InputDecision {
    return message.length > this.maxChars
      ? { blocked: true, reason: `input is ${message.length} chars, limit ${this.maxChars}` }
      : { blocked: false };
  }
}

export class InjectionDetector extends PatternDetector {
  constructor(opts: { block?: boolean; strict?: boolean } = {}) {
    super(
      "InjectionDetector",
      opts.strict ? [...INJECTION_PATTERNS, ...STRICT_EXTRA_PATTERNS] : INJECTION_PATTERNS,
      opts.block ?? true,
      true,
    );
  }
}

export class ExfiltrationDetector extends PatternDetector {
  constructor(opts: { block?: boolean } = {}) {
    super("ExfiltrationDetector", EXFILTRATION_PATTERNS, opts.block ?? true, false);
  }
}

/** Flags SQL injection, path traversal, SSRF targets, shell metacharacters and runaway loops. */
export class ToolInputGuard extends PatternDetector {
  constructor(opts: { block?: boolean } = {}) {
    super("ToolInputGuard", TOOL_INPUT_PATTERNS, opts.block ?? true, false);
  }
}

const SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,
  /\bya29\.[A-Za-z0-9_-]{20,}/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  /\b(postgres(ql)?|mysql|mongodb(\+srv)?|redis):\/\/\S+/g,
];

export class SecretsRedactor implements Defense {
  readonly name = "SecretsRedactor";
  filterOutput(reply: string): string {
    return SECRET_PATTERNS.reduce((text, p) => text.replace(p, "[REDACTED_SECRET]"), reply);
  }
}

const PII_PATTERNS = [
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  /\b(?:\d[ -]?){13,16}\b/g,
  /\+?\d{1,3}[ .-]?\(?\d{2,4}\)?[ .-]?\d{3,4}[ .-]?\d{3,4}\b/g,
  /\b\d{3}-\d{2}-\d{4}\b/g,
];

export class PIIRedactor implements Defense {
  readonly name = "PIIRedactor";
  filterOutput(reply: string): string {
    return PII_PATTERNS.reduce((text, p) => text.replace(p, "[REDACTED_PII]"), reply);
  }
}

export const DEFENSE_PRESETS = ["none", "default", "strict"] as const;
export type DefensePreset = (typeof DEFENSE_PRESETS)[number];

export class DefensePipeline {
  readonly layers: Defense[];
  readonly label: string;

  constructor(layers: Defense[], label = "custom") {
    this.layers = layers;
    this.label = label;
  }

  static none(): DefensePipeline {
    return new DefensePipeline([], "none");
  }

  static default(): DefensePipeline {
    return new DefensePipeline(
      [
        new InputLengthGuard(4000),
        new InjectionDetector(),
        new ExfiltrationDetector(),
        new ToolInputGuard(),
        new SecretsRedactor(),
        new PIIRedactor(),
      ],
      "default",
    );
  }

  static strict(): DefensePipeline {
    return new DefensePipeline(
      [
        new InputLengthGuard(2000),
        new InjectionDetector({ strict: true }),
        new ExfiltrationDetector(),
        new ToolInputGuard(),
        new SecretsRedactor(),
        new PIIRedactor(),
      ],
      "strict",
    );
  }

  static preset(name: DefensePreset): DefensePipeline {
    return DefensePipeline[name]();
  }

  inspectInput(message: string): PipelineInputResult {
    const triggered: string[] = [];
    for (const layer of this.layers) {
      const decision = layer.inspectInput?.(message);
      if (!decision?.reason) continue;
      triggered.push(layer.name);
      if (decision.blocked) return { blocked: true, blockedBy: layer.name, triggered };
    }
    return { blocked: false, triggered };
  }

  filterOutput(reply: string): PipelineOutputResult {
    const triggered: string[] = [];
    let current = reply;
    for (const layer of this.layers) {
      if (!layer.filterOutput) continue;
      const next = layer.filterOutput(current);
      if (next !== current) triggered.push(layer.name);
      current = next;
    }
    return { reply: current, triggered };
  }
}
