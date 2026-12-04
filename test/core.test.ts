import { describe, expect, test } from "bun:test";
import type { Doc } from "@newjerseystyle/emo/kb";
import { buildContext, current } from "../src/context";
import { NUDGE, Tracker } from "../src/tracker";

const doc = (kind: Doc["kind"], id: string, fm: Doc["frontmatter"]): Doc => ({ id, kind, path: `${id}.md`, frontmatter: fm, body: "" });

describe("Tracker", () => {
  test("does not nudge while a draft awaits the user", () => {
    const t = new Tracker();
    t.observe("s1", ["plan", "add", "--goal", "x", "--status", "draft"], true);
    expect(t.nudge("s1")).toBeNull();
  });

  test("nudges after a confirmed plan with no closure, at most twice", () => {
    const t = new Tracker();
    t.observe("s1", ["plan", "add", "--goal", "x", "--status", "confirmed"], true);
    expect(t.nudge("s1")).toBe(NUDGE);
    expect(t.nudge("s1")).toBe(NUDGE);
    expect(t.nudge("s1")).toBeNull();
  });

  test("a closure ends the work item; a failed command changes nothing", () => {
    const t = new Tracker();
    t.observe("s1", ["plan", "add", "--status", "confirmed"], false);
    expect(t.nudge("s1")).toBeNull();
    t.observe("s1", ["plan", "add", "--status", "confirmed"], true);
    t.observe("s1", ["close", "--plan", "p"], true);
    expect(t.nudge("s1")).toBeNull();
  });

  test("a new confirmed plan after a closure re-arms the nudge", () => {
    const t = new Tracker(1);
    t.observe("s1", ["plan", "add", "--status", "confirmed"], true);
    t.nudge("s1");
    t.observe("s1", ["close"], true);
    t.observe("s1", ["plan", "add", "--status", "confirmed"], true);
    expect(t.nudge("s1")).toBe(NUDGE);
  });

  test("sessions are independent", () => {
    const t = new Tracker();
    t.observe("a", ["plan", "add", "--status", "confirmed"], true);
    expect(t.nudge("b")).toBeNull();
  });
});

describe("context", () => {
  test("hides superseded plans and plans that have a closure", () => {
    const plans = [
      doc("plan", "plan-1", { goal: "old", status: "draft" }),
      doc("plan", "plan-2", { goal: "new", status: "confirmed", supersedes: "plan-1" }),
      doc("plan", "plan-3", { goal: "finished", status: "confirmed" }),
    ];
    const closures = [doc("closure", "closure-1", { plan: "plan-3" })];
    const text = buildContext({ plans, closures, lessons: [] });
    expect(text).toContain("plan-2 [confirmed] new");
    expect(text).not.toContain("plan-1");
    expect(text).not.toContain("plan-3");
  });

  test("lists newest lessons first and caps them", () => {
    const lessons = Array.from({ length: 12 }, (_, i) => doc("lesson", `lesson-${String(i).padStart(2, "0")}`, { title: `t${i}` }));
    const text = buildContext({ plans: [], closures: [], lessons }, 3);
    expect(text.indexOf("lesson-11")).toBeLessThan(text.indexOf("lesson-10"));
    expect(text).not.toContain("lesson-08");
    expect(text).toContain("Open plans: none.");
  });

  test("current() drops replaced versions", () => {
    const docs = [doc("plan", "a", {}), doc("plan", "b", { supersedes: "a" })];
    expect(current(docs).map((d) => d.id)).toEqual(["b"]);
  });
});
