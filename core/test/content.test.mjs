// Runs under `node --test core/test` and `bun test core/test` — no framework.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { buildContent, parseProblemMarkdown, parseStudyMarkdown } from "../content/parse.mjs";
import { loadContent } from "../content/node.mjs";

const PROMPT = `# Design a URL shortener
_Company: generic · Mode: depth · Time: 60 min · Level: senior/staff_

## Setting
A link company needs redirects.

## The ask
Design the redirect path.

## Given constraints
- 1B redirects/month
- p99 < 50ms

## Deliverables (what a strong answer covers)
Requirements, estimates, API, diagram, deep dive, trade-offs.

## Rules
Think aloud.
`;

test("parseProblemMarkdown reads the candidate-facing header and sections", () => {
  const problem = parseProblemMarkdown(PROMPT, { slug: "url-shortener" });
  assert.equal(problem.slug, "url-shortener");
  assert.equal(problem.title, "Design a URL shortener");
  assert.equal(problem.mode, "depth");
  assert.equal(problem.minutes, 60);
  assert.equal(problem.level, "senior/staff");
  assert.equal(problem.setting, "A link company needs redirects.");
  assert.equal(problem.ask, "Design the redirect path.");
  assert.deepEqual(problem.constraints, ["1B redirects/month", "p99 < 50ms"]);
  assert.match(problem.deliverables, /^Requirements, estimates/);
  assert.equal(problem.markdown, PROMPT);
  assert.ok(!("company" in problem), "problems/ entries carry no company field");
});

test("parseProblemMarkdown rejects a non-generic Company field", () => {
  const acme = PROMPT.replace("Company: generic", "Company: acme");
  assert.throws(() => parseProblemMarkdown(acme, { slug: "x" }), /must be Company: generic/);
});

test("parseProblemMarkdown defaults mode to breadth and throws on missing sections", () => {
  const breadthPrompt = PROMPT.replace("Mode: depth", "Mode: breadth");
  assert.equal(parseProblemMarkdown(breadthPrompt, { slug: "x" }).mode, "breadth");

  const noAsk = PROMPT.replace("## The ask\nDesign the redirect path.\n\n", "");
  assert.throws(() => parseProblemMarkdown(noAsk, { slug: "x" }), /missing "## The ask" section/);

  assert.throws(() => parseProblemMarkdown("# No header\n", { slug: "x" }), /missing "_Company/);
});

test("buildContent sorts problems by slug and never sees interviewer.md", () => {
  const content = buildContent({
    skillMarkdowns: {},
    rubricMarkdown: "intro\n\n| # | Dimension | Weak | Solid | Staff+ |\n|---|---|---|---|---|\n".concat(
      Array.from({ length: 10 }, (_, i) => `| ${i + 1} | D${i + 1} | w | s | p |`).join("\n"),
      "\n\n## Diagram-specific checks\n- a\n\n## Common senior-level failure modes\n- b\n",
    ),
    problemMarkdowns: {
      zeta: PROMPT,
      alpha: PROMPT,
    },
  });
  assert.deepEqual(content.problems.map(p => p.slug), ["alpha", "zeta"]);
  assert.equal(content.problemsBySlug.alpha.title, "Design a URL shortener");
  assert.ok(!("interviewerMd" in content.problemsBySlug.alpha));
});

test("loadContent scans problems/ off disk and finds the real, generic-only catalogue", () => {
  const content = loadContent();
  assert.ok(content.problems.length >= 15, `expected 15+ problems, found ${content.problems.length}`);
  assert.ok(content.problemsBySlug["url-shortener"], "url-shortener should be scanned");
  // Every real problem parses (parseProblemMarkdown already rejects a
  // non-generic Company field), so nothing here can be company-flavoured.
  for (const problem of content.problems) {
    assert.ok(!("company" in problem));
  }
});

const STUDY = `# Study notes: x

## Short answer
Mint codes from a counter. Serve redirects from a cache.
Log clicks off the request path.

## Key trade-offs
- **Counter or hash.** One tension. Two sentences.
- **Cache or fresh.** Another.
- **Sync or async.** A third.

## Common mistakes
- **Skipping the unique index.** Races.
- **Ignoring expiry.** Stale.
- **No kill path.** Abuse.
`;

test("parseStudyMarkdown reads both lists into title and text", () => {
  const study = parseStudyMarkdown(STUDY);
  assert.deepEqual(study.tradeoffs[0], { title: "Counter or hash", text: "One tension. Two sentences." });
  assert.equal(study.tradeoffs.length, 3);
  assert.equal(study.mistakes[2].title, "No kill path");
  assert.equal(study.shortAnswer, "Mint codes from a counter. Serve redirects from a cache. Log clicks off the request path.");
});

test("parseStudyMarkdown wants a plain short answer of 3 to 5 sentences", () => {
  assert.throws(() => parseStudyMarkdown(STUDY.replace("## Short answer", "## Answer")), /missing "## Short answer"/);
  assert.throws(() => parseStudyMarkdown(STUDY.replace("Log clicks off the request path.", "")), /needs 3 to 5 sentences, found 2/);
  assert.throws(() => parseStudyMarkdown(STUDY.replace("Log clicks", "- Log clicks")), /one plain paragraph/);
});

test("parseStudyMarkdown rejects a missing section, a bad line and a wrong count", () => {
  assert.throws(() => parseStudyMarkdown("## Key trade-offs\n"), /needs 3 to 5|missing/);
  assert.throws(() => parseStudyMarkdown(STUDY.replace("## Common mistakes", "## Other")), /missing "## Common mistakes"/);
  assert.throws(() => parseStudyMarkdown(STUDY.replace("- **Ignoring expiry.** Stale.", "- plain bullet")), /not "- \*\*Title/);
  assert.throws(() => parseStudyMarkdown(STUDY.replace(/- \*\*No kill path.*\n/, "")), /needs 3 to 5 entries, found 2/);
});

test("buildContent attaches study notes by slug and leaves null without them", () => {
  const content = buildContent({
    skillMarkdowns: {},
    rubricMarkdown: loadContent().rubricMarkdown,
    problemMarkdowns: { alpha: PROMPT, beta: PROMPT },
    studyMarkdowns: { alpha: STUDY },
  });
  assert.equal(content.problemsBySlug.alpha.study.tradeoffs.length, 3);
  assert.equal(content.problemsBySlug.beta.study, null);
});

const words = text => text.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) ?? [];
const shingles = (text, n) => {
  const list = words(text);
  const out = new Set();
  for (let i = 0; i + n <= list.length; i++) out.add(list.slice(i, i + n).join(" "));
  return out;
};

test("every real short answer is its own prose and keeps the hidden notes hidden", () => {
  const problems = loadContent().problems;
  const seen = [];
  for (const p of problems) {
    const answer = p.study.shortAnswer;
    assert.ok(answer.length > 300 && answer.length < 900, `${p.slug}: short answer is ${answer.length} chars`);
    assert.ok(!/[\u2014\u2013]/.test(answer), `${p.slug}: dash in the short answer`);
    // No run of six words lifted from interviewer.md, the hidden answer key.
    const hidden = readFileSync(new URL(`../../problems/${p.slug}/interviewer.md`, import.meta.url), "utf8");
    const lifted = [...shingles(answer, 6)].filter(s => shingles(hidden, 6).has(s));
    assert.deepEqual(lifted, [], `${p.slug}: short answer repeats interviewer.md`);
    // Distinct from every other answer, well clear of a near-copy.
    const own = shingles(answer, 3);
    for (const other of seen) {
      const shared = [...own].filter(s => other.set.has(s)).length;
      const similarity = shared / (own.size + other.set.size - shared);
      assert.ok(similarity < 0.1, `${p.slug} and ${other.slug} share ${similarity.toFixed(2)} of their 3-word runs`);
    }
    seen.push({ slug: p.slug, set: own });
  }
});

test("every real problem has 3 to 5 trade-offs and mistakes, free of hidden-key language", () => {
  const content = loadContent();
  assert.equal(content.problems.length, 15);
  for (const p of content.problems) {
    assert.ok(p.study, `${p.slug} has no study.md`);
    for (const list of [p.study.tradeoffs, p.study.mistakes]) {
      assert.ok(list.length >= 3 && list.length <= 5, `${p.slug}: ${list.length} entries`);
      for (const e of list) {
        assert.ok(e.title.length > 3 && e.text.length > 40, `${p.slug}: thin entry "${e.title}"`);
        assert.ok(!/[\u2014\u2013]/.test(`${e.title}${e.text}`), `${p.slug}: dash in "${e.title}"`);
      }
    }
    assert.ok(!("interviewerMd" in p));
  }
});
