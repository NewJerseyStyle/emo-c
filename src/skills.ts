import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@newjerseystyle/emo/kb";

export interface SkillFile {
  name: string;
  description: string;
  path: string;
  content: string;
}

/** The emo-* skills shipped with emo-a (the process is defined once, there). */
export function loadSkills(): SkillFile[] {
  const root = path.join(path.dirname(fileURLToPath(import.meta.resolve("@newjerseystyle/emo/package.json"))), "skills");
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(root, e.name, "SKILL.md")))
    .map((e) => {
      const file = path.join(root, e.name, "SKILL.md");
      const text = fs.readFileSync(file, "utf8");
      const frontmatter = parse(text)?.frontmatter ?? {};
      return {
        name: typeof frontmatter.name === "string" ? frontmatter.name : e.name,
        description: typeof frontmatter.description === "string" ? frontmatter.description : "",
        path: file,
        content: text,
      };
    });
}
