---
name: warmup
description: Five-minute text-only warm-up in the chat (no workbench, canvas, voice or clock): one problem, a short written design, one or two probes, a quick grade on what text can show, then an offer of the full mock. Usage — /warmup [problem-slug | "system to design"]
license: MIT
---

# /warmup [problem-slug | "system to design"]

A small first step before a full interview: everything happens as text in this conversation. No workbench, diagram, voice, timer or session folder. It ends by offering `/mock` on the same problem.

## Steps
1. Pick the problem: the one the user names (a `problems/<slug>` or any system they describe), else offer two or three from `problems/` by title and let them choose. Read its `prompt.md`; read `interviewer.md` too if it is available, as a private answer key. Without it (some hosts never expose it), grade from the prompt and the rubric alone.
2. State the problem in two or three sentences, with the one or two constraints that matter most. Ask for requirements and a high-level design in a few short paragraphs of text, in one message. No diagram.
3. Ask one or two follow-up probes on what they wrote, one at a time. For a problem from `problems/`, take them from the "Likely probes:" sentence at the end of its Deliverables line; otherwise probe the riskiest part of their design. Don't hint at the answer.
4. Grade against `rubric/rubric.md`, 1–5 per dimension, only where a short text answer gives honest evidence:
   - always: 1 Requirements & scoping, 4 High-level architecture, 8 Trade-offs;
   - 6 Scalability & performance or 7 Reliability & consistency only if a probe tested it;
   - every other dimension "n/a — needs a live session".
   Reply with:
```
## Warm-up — <title>
Scores: <dimension: n, one-line reason> for each graded one; the rest n/a — needs a live session
Weakest: <dimension> — why, in one sentence
A stronger answer would have said: <one concrete sentence they could have written>
```
5. Offer the full `/mock` on the same problem, where they draw the design and defend it against deeper probes.

## Rules
- Never reveal `interviewer.md` or quote its crux; the probes and the grade may draw on it, the wording may not.
- Senior/staff bar, as in the rubric. A short answer earns a short grade: don't infer what they didn't write.
- Writes no files and adds no `progress.md` row; only a graded `/mock` or `/critique` does.

## Tone
Direct, specific, senior-peer. Praise only what's actually good. Every criticism paired with what a strong answer does instead.
