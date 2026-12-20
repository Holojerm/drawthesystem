# Draw the System

System design interview practice with any AI coding agent, a real Excalidraw canvas, and your voice — tailored to the company you're interviewing with.

Your agent (Claude Code, Codex CLI, Cursor, Gemini CLI, OpenCode, …) plays researcher, interviewer, and grader via portable [Agent Skills](https://agentskills.io). A local Nuxt workbench provides the whiteboard, brief, timer, and voice panel. Everything is files in this repo: no accounts, no hosted service, any model.

## Free locally, or hosted

This repo is the whole tool. Run it on your machine for free, forever, under the MIT license.

If you would rather not run it, there is a hosted version at [drawthesystem.com](https://drawthesystem.com). It gives you a hosted workspace (canvas, brief, timer, voice). Your own Claude connects to it over MCP and plays interviewer and grader, using the same skills and rubric as this repo. Every new account gets one free graded session; after that, a 30-day pass is $20 and does not auto-renew unless you turn that on. Sessions and progress move between the two with `/export` and `/import`.

```
/research stripe <job-url>   # eng blog, talks, scale, reported prompts → companies/stripe/profile.md
/scenario stripe 3           # company-flavoured prompt + hidden interviewer notes + canvas → sessions/…
/warmup url-shortener        # five minutes, text only in the chat: short design, a probe or two, quick grade
/mock --voice                # timed, spoken mock interview; "look at the diagram" any time → feedback.md
/critique                    # async: grade canvas + notes against the rubric
/solution                    # reference architecture: full map + realistic 45-min answer + diff vs. yours
/progress                    # trends per rubric dimension, what to drill next
/export · /import            # move sessions + progress to/from Draw the System cloud (or another checkout)
```

## Quick start

Requires [Bun](https://bun.sh) ≥ 1.2.

```bash
git clone https://github.com/Holojerm/drawthesystem && cd drawthesystem
bun install && bun run web        # workbench → http://localhost:7788
```

In a second terminal at the repo root, start your agent (`claude`, `codex`, …); skills in `skills/` are auto-discovered. Run `/research <company>`, then `/scenario <slug>`, open the session in the workbench, and `/mock --voice`.

`bun run demo` creates a sample session to try immediately.

## Layout

| Path | Purpose |
|---|---|
| `skills/*/SKILL.md` | The skills, in the open Agent Skills format |
| `skills/research/references/researcher.md` | Research playbook and profile template |
| `rubric/rubric.md` | 10 dimensions, 1–5, senior vs. staff bars, diagram checks |
| `problems/<slug>/` | 15 generic practice problems: `prompt.md` (what the candidate sees), `study.md` (a short answer, key trade-offs and common mistakes for that problem, for study and review, not for use mid-interview), `interviewer.md` (hidden answer key) and `notes.md` |
| `web/` | Nuxt 4 + Nuxt UI workbench: dashboard, companies, session workspace with embedded Excalidraw (autosaves to `canvas.excalidraw`), notes, feedback/solution tabs, timer, voice panel |
| `core/` | `@drawthesystem/core` workspace package — the generator/reader as importable functions (the `scripts/` CLIs are thin shims over it) |
| `scripts/excalidraw.mjs` | JSON graph spec → `.excalidraw` (how the agent draws) |
| `scripts/read-excalidraw.mjs` | `.excalidraw` → text summary of boxes/arrows/labels (how the agent sees your diagram) |
| `scripts/session.mjs` | Shared interview clock (`start` / `elapsed` / `pause` / `resume` / `stop`) the workbench timer follows |
| `scripts/voice.mjs` | `speak` / `listen` CLI used by `/mock --voice`; `serve` is a zero-dep fallback page |
| `scripts/to-clipboard.mjs` | Copy a diagram in Excalidraw's paste format for excalidraw.com |
| `scripts/bundle.mjs` | `export` / `import` one JSON bundle of `sessions/` + `progress.md` — the same file the cloud app exports and imports, so work moves both ways with a preview and per-session conflict choices |

`sessions/` and `companies/` are git-ignored; `progress.md` is tracked.

## How it fits together

```
agent ──runs──▶ skills/*.md ──read/write──▶ sessions/<id>/{prompt,interviewer,notes,feedback,solution}.md
  │                                          sessions/<id>/canvas.excalidraw ◀──autosave── workbench (Excalidraw)
  └──bun scripts/voice.mjs speak|listen──▶ workbench /api/voice ◀──▶ browser STT/TTS
```

The agent only reads/writes files and calls two small CLIs, which keeps it model- and agent-agnostic.

## Voice

Web Speech API: free, no keys, Chrome or Safari. Push-to-talk (hold Space), voice and rate selectable. Chrome sends recognition audio to Google; Safari runs on-device. Premium engines plug into the two `PLUGGABLE` functions in `web/app/composables/useVoice.ts`.

## Without the workbench

`bun scripts/to-clipboard.mjs <file>.excalidraw` → Cmd+V on excalidraw.com → *Save to…* over `sessions/<id>/canvas.excalidraw`. `bun scripts/voice.mjs serve` for a bare voice page.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Wanted: freehand-diagram heuristics in `core/src/read-excalidraw.mjs`, more generator `kind`s/layouts, premium voice adapters, rubric variants (ML system design, mid-level).

## License

[MIT](LICENSE)
