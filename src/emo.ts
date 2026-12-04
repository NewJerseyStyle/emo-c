import { run } from "@newjerseystyle/emo/cli";

export interface EmoResult {
  ok: boolean;
  text: string;
}

/** Run one `emo` command in-process (the same code path as the CLI). */
export function runEmo(args: string[], cwd: string): EmoResult {
  const out: string[] = [];
  const err: string[] = [];
  const code = run(args, { cwd, out: (l) => out.push(l), err: (l) => err.push(l), readStdin: () => "" });
  return { ok: code === 0, text: [...out, ...err].join("\n") };
}
