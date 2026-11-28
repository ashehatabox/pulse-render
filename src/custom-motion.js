// The Director's "custom" shots: an animation written for one shot (by Pulse's
// motion designer), run inside the template with a small API. The code is
// checked here before it reaches the page: it may only animate what it's given.

const BANNED = [
  /\bfetch\b/, /XMLHttpRequest/, /WebSocket/, /EventSource/, /\bimport\b/, /\brequire\b/, /\beval\b/, /\bFunction\b/,
  /document\.cookie/, /localStorage/, /sessionStorage/, /indexedDB/, /navigator\./, /location\b/, /window\./, /globalThis/,
  /\bsetTimeout\b/, /\bsetInterval\b/, /requestAnimationFrame/, /Math\.random/, /Date\.now/, /new Date/, /performance\./,
  /<\s*script/i, /innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\.src\s*=/, /url\s*\(/i, /postMessage/, /\bopen\s*\(/, /__proto__/, /constructor\s*\[/,
];

/** Plain reason the code can't run, or null when it's fine. */
export function customMotionProblem(code) {
  if (typeof code !== "string" || !code.trim()) return "no code";
  if (code.length > 5000) return "too long";
  for (const re of BANNED) if (re.test(code)) return `uses something a shot may not (${re.source})`;
  // Braces and parentheses must balance, so a half-written snippet never reaches the page.
  let depth = 0;
  for (const ch of code.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "")) {
    if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    if (ch === "}" || ch === ")" || ch === "]") depth -= 1;
    if (depth < 0) return "unbalanced brackets";
  }
  return depth === 0 ? null : "unbalanced brackets";
}

/** Beats whose custom code fails the check play as a drift; the rest keep their code. */
export function checkCustomBeats(full, log = console.log) {
  const beats = (full.data?.beats ?? []).map((b, i) => {
    if (!b || b.recipe !== "custom") return b;
    const problem = customMotionProblem(b.code);
    if (!problem) return b;
    log(`Custom shot ${i + 1} can't run (${problem}); a drift instead.`);
    const { code, ...rest } = b;
    return { ...rest, recipe: b.media ? "drift" : "statement" };
  });
  return { ...full, data: { ...full.data, beats } };
}
