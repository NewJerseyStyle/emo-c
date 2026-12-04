import type { Doc } from "@newjerseystyle/emo/kb";

const str = (d: Doc, key: string): string => (typeof d.frontmatter[key] === "string" ? (d.frontmatter[key] as string) : "");

/** Documents not replaced by a later version. */
export function current(docs: Doc[]): Doc[] {
  const replaced = new Set(docs.map((d) => str(d, "supersedes")).filter((s) => s !== ""));
  return docs.filter((d) => !replaced.has(d.id));
}

/**
 * The project context injected into every model call: plans still open (draft or confirmed with no closure)
 * and the newest lessons. Kept short on purpose; the agent reads full documents with `emo show`.
 */
export function buildContext(input: { plans: Doc[]; closures: Doc[]; lessons: Doc[] }, maxLessons = 8): string {
  const closed = new Set(input.closures.map((c) => str(c, "plan")));
  const open = current(input.plans).filter((p) => ["draft", "confirmed"].includes(str(p, "status")) && !closed.has(p.id));
  const lessons = current(input.lessons)
    .sort((a, b) => (a.id < b.id ? 1 : -1))
    .slice(0, maxLessons);

  const lines = ["This project keeps its plans, lessons and closures with emo (use the `emo` tool; follow the emo-ba, emo-pm and emo-closure skills)."];
  lines.push(open.length === 0 ? "Open plans: none." : "Open plans:");
  for (const p of open) lines.push(`- ${p.id} [${str(p, "status")}] ${str(p, "goal")}`);
  if (lessons.length > 0) {
    lines.push("Recent lessons (read with `emo show <id>` when relevant):");
    for (const l of lessons) lines.push(`- ${l.id}: ${str(l, "title")}`);
  }
  return lines.join("\n");
}
