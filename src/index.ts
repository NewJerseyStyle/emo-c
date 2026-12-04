import fs from "node:fs";
import path from "node:path";
import { Plugin } from "@opencode/plugin";
import { openStore } from "@newjerseystyle/emo/kb";
import { buildContext } from "./context";
import { runEmo } from "./emo";
import { loadSkills } from "./skills";
import { Tracker } from "./tracker";

const TOOL_DESCRIPTION =
  "Run an emo command for the project's plans, lessons, decisions and closures. " +
  "`args` are the words after `emo`, for example [\"list\",\"lesson\"] or [\"plan\",\"add\",\"--goal\",\"...\",\"--status\",\"draft\"]. " +
  "Use [\"help\"] for the command list. The skills emo-ba, emo-pm and emo-closure describe when to use which command.";

export default Plugin.define({
  id: "emo",
  async setup(ctx) {
    const dir = ctx.location.directory;
    const tracker = new Tracker();
    const initialised = () => fs.existsSync(path.join(dir, ".emo", "exp"));

    // The process lives in emo-a's skills; registering them here keeps one definition for both agents.
    const skills = loadSkills();
    await ctx.skill.transform((editor) => {
      for (const s of skills) {
        editor.add({ id: s.name, name: s.name, description: s.description, autoinvoke: true, path: s.path, content: s.content } as never);
      }
    });

    await ctx.tool.transform((editor) => {
      editor.add({
        name: "emo",
        description: TOOL_DESCRIPTION,
        input: { type: "object", properties: { args: { type: "array", items: { type: "string" } } }, required: ["args"] },
        options: { codemode: false },
        execute: async (input: { args: string[] }, context: { sessionID: string }) => {
          const result = runEmo(input.args, dir);
          tracker.observe(context.sessionID, input.args, result.ok);
          return { content: result.ok ? result.text : `error: ${result.text}` };
        },
      } as never);
    });

    // Project context for every model call, only once the project opted in with `emo init`.
    await ctx.session.hook("context", (event) => {
      if (!initialised()) return;
      try {
        const store = openStore({ repo: dir });
        const text = buildContext({ plans: store.list("plan"), closures: store.list("closure"), lessons: store.list("lesson") });
        event.system.push({ type: "text", text } as never);
      } catch {
        // A broken knowledge base must never break the agent loop; `emo validate` reports it.
      }
    });

    // A run that ended with a confirmed plan and no closure gets one reminder (the agent may not be trusted to remember).
    void (async () => {
      for await (const event of ctx.event.subscribe({ types: ["session.execution.succeeded"] })) {
        const sessionID = (event as { sessionID?: string; data?: { sessionID?: string } }).data?.sessionID;
        if (sessionID === undefined) continue;
        const text = tracker.nudge(sessionID);
        if (text !== null) await ctx.session.prompt({ sessionID, text } as never).catch(() => undefined);
      }
    })().catch(() => undefined);
  },
});
