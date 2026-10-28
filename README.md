# emo-c

**emo for OpenCode 2.** An OpenCode plugin that gives a team a near-SDLC loop around the coding agent: clarify → plan → execute → close → remember. Plans, decisions, lessons and closures live in the project's own git repository on a dedicated `exp` branch, so every teammate's agent shares them and nothing is lost when a session ends.

emo-c is a thin adapter. The knowledge store, the `emo` command set and the process skills (emo-ba, emo-pm, emo-closure) are defined once in [emo-a](https://github.com/NewJerseyStyle/emo-a) and pinned here by commit. The sibling [emo-a](https://github.com/NewJerseyStyle/emo-a) drives [omo](https://github.com/code-yeongyu/oh-my-openagent) instead of OpenCode. The original OpenCode 1 plugin, [emo](https://github.com/NewJerseyStyle/emo), is archived.

**OpenCode 2 only** (verified against 2.2.0). OpenCode 1 has a different plugin API and is not supported.

## What the plugin does

| Hook | Behavior |
| --- | --- |
| `skill.transform` | registers emo-a's `emo-ba`, `emo-pm`, `emo-closure` skills |
| `tool.transform` | one tool, `emo`, that runs the emo command set in-process (`args` = the words after `emo`) |
| `session.hook("context")` | once the project has run `emo init`: injects open plans and the newest lessons into every model call |
| `event` (`session.execution.succeeded`) | if a run ends with a **confirmed** plan and no closure, sends one reminder (max 2). A draft awaiting the user's yes is never nudged; the human gate stays human. |

The agent is not trusted to remember closure. The reminder is the same check emo-a's driver does from outside.

## Install

Requires OpenCode 2 and git >= 2.42.

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

Clone this repo, install once, and point your project's `opencode.json` at the directory (this is the form the live test uses):

```bash
git clone https://github.com/NewJerseyStyle/emo-c && cd emo-c && bun install
```

```json
{ "plugins": ["/absolute/path/to/emo-c"] }
```

Installing straight from a git URL or npm is not set up yet (not verified with OpenCode 2).

Then, in the project, ask the agent to set up emo (it runs `emo init`, which mounts the `exp` branch at `.emo/exp`, git-ignored on code branches), or run it yourself with the `emo-a` CLI.

## Status

- Unit tests cover the reminder logic and the injected context (`bun test`).
- **Live run passed** (`bun run e2e:live`, OpenCode 2.2.0, `opencode/glm-5.3-flash-free`, throwaway project): the agent clarified, drafted a plan, confirmed it, added tasks and an estimate, did the work, wrote a lesson and a closure itself; the store validated. One run on one trivial task is evidence the loop works, not a measure of reliability.
- Not verified: whether the reminder turn completes under `opencode run` (that command exits after the first reply; it is sent, but the CLI may leave before it is processed) and behavior with goal-loop plugins.
- OpenCode 2's plugin API is young. The adapter is deliberately small (about 100 lines) so a breaking change costs one file; re-run the live test before bumping the OpenCode version.

## Develop

```bash
bun install
bun run typecheck
bun test
OPENCODE_BIN=/path/to/opencode bun run e2e:live
```

On Windows with Git Bash, the live script sets `PWD` for the child process; OpenCode otherwise follows the caller's `PWD` instead of the spawn directory.

## License

MIT
