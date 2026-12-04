// Live end-to-end: a real OpenCode 2 with the emo-c plugin and a real model works on a throwaway project.
// Env: OPENCODE_BIN (default opencode), E2E_MODEL (default opencode/glm-5.3-flash-free), E2E_KEEP=1 keeps the project.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openStore } from "@newjerseystyle/emo/kb";
import { runEmo } from "../src/emo";

const root = path.resolve(import.meta.dir, "..");
const bin = process.env.OPENCODE_BIN ?? "opencode";
const model = process.env.E2E_MODEL ?? "opencode/glm-5.3-flash-free";
const task =
  process.argv[2] ??
  "New goal: add a file notes.md with one line describing this demo project. Use this project's emo process.";

const project = fs.mkdtempSync(path.join(os.tmpdir(), "emoc-live-"));
const git = (...args: string[]) => execFileSync("git", args, { cwd: project, stdio: "ignore" });
git("init", "-q", "-b", "main");
git("-c", "user.name=ada", "-c", "user.email=ada@example.com", "commit", "-q", "--allow-empty", "-m", "init");
const identity = { GIT_AUTHOR_NAME: "ada", GIT_COMMITTER_NAME: "ada", GIT_AUTHOR_EMAIL: "ada@example.com", GIT_COMMITTER_EMAIL: "ada@example.com" };
Object.assign(process.env, identity);
fs.writeFileSync(path.join(project, "opencode.json"), JSON.stringify({ plugins: [root.split(path.sep).join("/")] }, null, 2));

console.log(`project: ${project}\nmodel:   ${model}\nbinary:  ${bin}`);
console.log("emo init:", runEmo(["init"], project).text);

const started = Date.now();
const r = spawnSync(bin, ["run", "--standalone", "--auto", "-m", model, task], {
  cwd: project,
  encoding: "utf8",
  timeout: Number(process.env.E2E_TIMEOUT_MS ?? 600_000),
  // Git Bash exports PWD of the caller; OpenCode follows it instead of the spawn cwd.
  env: { ...process.env, ...identity, PWD: project },
});
console.log(`\nfinished in ${Math.round((Date.now() - started) / 1000)}s, exit ${r.status}`);
console.log("--- output (tail) ---\n" + (r.stdout ?? "").split("\n").slice(-25).join("\n"));
if (r.error) console.log("spawn error:", r.error.message);

const store = openStore({ repo: project, author: "ada" });
const plans = store.list("plan");
const closures = store.list("closure");
console.log(`\nplans: ${plans.map((p) => `${p.id}[${p.frontmatter.status}]`).join(", ") || "none"}`);
console.log(`closures: ${closures.map((c) => c.id).join(", ") || "none"} | lessons: ${store.list("lesson").length}`);
console.log("store problems:", store.validateAll().length === 0 ? "none" : JSON.stringify(store.validateAll()));
console.log("project files:", fs.readdirSync(project).filter((f) => !f.startsWith(".")).join(", "));
if (process.env.E2E_KEEP !== "1") fs.rmSync(project, { recursive: true, force: true });
process.exit(closures.length > 0 && r.status === 0 ? 0 : 1);
