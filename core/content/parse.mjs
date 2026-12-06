/**
 * parse.mjs — pure string parsers for the skill and rubric markdown.
 * Runtime-agnostic (no fs, no Node APIs): runs in Node, Bun, and Workers.
 * Throws loudly on anything it can't parse — a failed parse should break CI
 * in this repo, not a downstream build.
 */

/**
 * Parse a SKILL.md: strictly flat `key: value` YAML frontmatter between ---
 * fences, then the markdown body.
 */
export function parseSkillMarkdown(markdown, { source = "SKILL.md" } = {}) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(markdown);
  if (!m) throw new Error(`${source}: missing frontmatter fences`);
  const frontmatter = {};
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`${source}: unparseable frontmatter line: ${line}`);
    frontmatter[kv[1]] = kv[2].trim();
  }
  for (const key of ["name", "description", "license"]) {
    if (!frontmatter[key]) throw new Error(`${source}: frontmatter missing "${key}"`);
  }
  return {
    name: frontmatter.name,
    description: frontmatter.description,
    license: frontmatter.license,
    body: markdown.slice(m[0].length),
    markdown,
    references: {},
  };
}

/** Parse rubric.md into its intro, 10-dimension table, and check/failure lists. */
export function parseRubricMarkdown(markdown) {
  const lines = markdown.split("\n");
  const dimensions = [];
  let introEnd = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const cells = splitRow(lines[i]);
    if (!cells) continue;
    if (/^\d+$/.test(cells[0])) {
      if (introEnd === lines.length) introEnd = Math.min(introEnd, i - 2); // table header + divider
      if (cells.length !== 5) throw new Error(`rubric.md: expected 5 cells in row: ${lines[i]}`);
      dimensions.push({
        n: Number(cells[0]),
        name: cells[1].replace(/\*\*/g, ""),
        weak: cells[2],
        solid: cells[3],
        staffPlus: cells[4],
      });
    }
  }
  if (dimensions.length !== 10) throw new Error(`rubric.md: expected 10 dimensions, found ${dimensions.length}`);
  return {
    intro: lines.slice(0, introEnd).join("\n").trim(),
    dimensions,
    diagramChecks: bulletsUnder(lines, "## Diagram-specific checks"),
    failureModes: bulletsUnder(lines, "## Common senior-level failure modes"),
  };
}

function splitRow(line) {
  if (!line.startsWith("|")) return null;
  const cells = line.split("|").map(c => c.trim());
  return cells.slice(1, -1); // drop the empty ends
}

function bulletsUnder(lines, heading) {
  const start = lines.findIndex(l => l.startsWith(heading));
  if (start === -1) throw new Error(`rubric.md: heading not found: ${heading}`);
  const out = [];
  for (let i = start + 1; i < lines.length && !lines[i].startsWith("## "); i++) {
    if (lines[i].startsWith("- ")) out.push(lines[i].slice(2).trim());
  }
  if (!out.length) throw new Error(`rubric.md: no bullets under: ${heading}`);
  return out;
}

/**
 * Parse a problems/<slug>/prompt.md (the same candidate-facing template
 * skills/scenario/SKILL.md generates for a live session) into structured
 * problem content for public consumption.
 *
 * Only ever called on problems/ — a deliberately public, version-controlled
 * directory of generic (company-less) practice problems. Never on sessions/
 * or companies/: those are gitignored, fork-local personal practice data
 * (someone's own interview targets and history) and must never be imported
 * here. This function also never reads a problem's interviewer.md; that file
 * is the hidden answer key and is parsed by nothing in this module.
 */
export function parseProblemMarkdown(markdown, { slug, source = "prompt.md" } = {}) {
  const lines = markdown.split("\n");
  const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  if (!title) throw new Error(`${source}: missing "# Title" heading`);

  const headerIndex = lines.findIndex(l => /^_.*Company:.*_\s*$/.test(l.trim()));
  if (headerIndex === -1) throw new Error(`${source}: missing "_Company: … · Mode: …_" header line`);
  const header = lines[headerIndex].trim().replace(/^_/, "").replace(/_$/, "");
  const fields = {};
  for (const part of header.split("·")) {
    const kv = /^\s*([A-Za-z]+):\s*(.+?)\s*$/.exec(part);
    if (!kv) throw new Error(`${source}: unparseable header field: "${part}"`);
    fields[kv[1].toLowerCase()] = kv[2];
  }
  if (!fields.company) throw new Error(`${source}: header missing "Company:"`);
  if (fields.company.toLowerCase() !== "generic") {
    throw new Error(`${source}: problems/ entries must be Company: generic, found "${fields.company}"`);
  }

  const sections = {};
  let current = null;
  for (const line of lines.slice(headerIndex + 1)) {
    const h = /^##\s+(.+)$/.exec(line);
    if (h) {
      current = h[1].trim();
      sections[current] = [];
      continue;
    }
    if (current) sections[current].push(line);
  }
  const sectionBody = name => (sections[name] ?? []).join("\n").trim();
  const bullets = text => text.split("\n").map(l => l.trim()).filter(l => l.startsWith("- ")).map(l => l.slice(2).trim());

  const settingKey = "Setting";
  const askKey = "The ask";
  const constraintsKey = "Given constraints";
  const deliverablesKey = Object.keys(sections).find(k => k.startsWith("Deliverables"));
  for (const [label, key] of [["Setting", settingKey], ["The ask", askKey], ["Given constraints", constraintsKey], ["Deliverables", deliverablesKey]]) {
    if (!key || !(key in sections)) throw new Error(`${source}: missing "## ${label}" section`);
  }

  return {
    slug,
    title,
    mode: /depth/i.test(fields.mode ?? "") ? "depth" : "breadth",
    minutes: Number(fields.time?.match(/\d+/)?.[0]) || 45,
    level: fields.level ?? "senior/staff",
    setting: sectionBody(settingKey),
    ask: sectionBody(askKey),
    constraints: bullets(sectionBody(constraintsKey)),
    deliverables: sectionBody(deliverablesKey),
    markdown,
  };
}

/**
 * Parse a problems/<slug>/study.md: candidate-facing study notes with three
 * sections. "## Short answer" is one paragraph of 3 to 5 sentences (how to
 * design it and where it gets hard) that must make sense quoted on its own.
 * "## Key trade-offs" and "## Common mistakes" are each 3 to 5 bullets shaped
 * `- **Title.** Body text.` Throws on anything else, so a malformed note
 * breaks CI here rather than a downstream page. Never reads interviewer.md.
 */
export function parseStudyMarkdown(markdown, { source = "study.md" } = {}) {
  const sections = {};
  let current = null;
  for (const line of markdown.split("\n")) {
    const h = /^##\s+(.+)$/.exec(line);
    if (h) {
      current = h[1].trim();
      sections[current] = [];
    } else if (current) sections[current].push(line);
  }
  const entries = name => {
    const lines = sections[name];
    if (!lines) throw new Error(`${source}: missing "## ${name}" section`);
    const out = lines
      .filter(l => l.trim())
      .map(l => {
        const m = /^- \*\*(.+?)\.?\*\*\s+(\S[\s\S]*)$/.exec(l.trim());
        if (!m) throw new Error(`${source}: "## ${name}" line is not "- **Title.** text": ${l}`);
        return { title: m[1].trim(), text: m[2].trim() };
      });
    if (out.length < 3 || out.length > 5) throw new Error(`${source}: "## ${name}" needs 3 to 5 entries, found ${out.length}`);
    return out;
  };
  return { shortAnswer: paragraph("Short answer"), tradeoffs: entries("Key trade-offs"), mistakes: entries("Common mistakes") };

  function paragraph(name) {
    const lines = sections[name];
    if (!lines) throw new Error(`${source}: missing "## ${name}" section`);
    const text = lines.map(l => l.trim()).filter(Boolean);
    if (text.some(l => /^([-*+]|\d+\.|#|>)\s/.test(l))) throw new Error(`${source}: "## ${name}" must be one plain paragraph`);
    const joined = text.join(" ");
    // A sentence ends at . ! or ? followed by a space and a capital letter, or at the very end.
    const sentences = joined.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
    if (sentences.length < 3 || sentences.length > 5) throw new Error(`${source}: "## ${name}" needs 3 to 5 sentences, found ${sentences.length}`);
    return joined;
  }
}

/** Assemble the public content shape from raw markdown strings. */
export function buildContent({ skillMarkdowns, references = {}, rubricMarkdown, problemMarkdowns = {}, studyMarkdowns = {} }) {
  const skills = Object.entries(skillMarkdowns)
    .map(([name, md]) => {
      const skill = parseSkillMarkdown(md, { source: `skills/${name}/SKILL.md` });
      if (skill.name !== name) throw new Error(`skills/${name}: frontmatter name is "${skill.name}"`);
      skill.references = references[name] ?? {};
      return skill;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const problems = Object.entries(problemMarkdowns)
    .map(([slug, md]) => {
      const problem = parseProblemMarkdown(md, { slug, source: `problems/${slug}/prompt.md` });
      const study = studyMarkdowns[slug];
      problem.study = study ? parseStudyMarkdown(study, { source: `problems/${slug}/study.md` }) : null;
      return problem;
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
  return {
    skills,
    skillsByName: Object.fromEntries(skills.map(s => [s.name, s])),
    rubricMarkdown,
    rubric: parseRubricMarkdown(rubricMarkdown),
    problems,
    problemsBySlug: Object.fromEntries(problems.map(p => [p.slug, p])),
  };
}
