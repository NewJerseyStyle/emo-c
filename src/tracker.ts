export const NUDGE =
  "You confirmed a plan in this session but no closure is recorded yet. " +
  "If the work is done, stalled or dropped, follow the emo-closure skill now: write any lessons, then close the plan with the emo tool. " +
  "If you are blocked waiting for the user, say in one line what you need and do not close.";

interface State {
  confirmed: boolean;
  closed: boolean;
  nudges: number;
}

/** Per-session work-item state, fed by the emo commands the agent actually ran successfully. */
export class Tracker {
  private readonly sessions = new Map<string, State>();

  constructor(private readonly maxNudges = 2) {}

  private state(sessionID: string): State {
    let s = this.sessions.get(sessionID);
    if (s === undefined) {
      s = { confirmed: false, closed: false, nudges: 0 };
      this.sessions.set(sessionID, s);
    }
    return s;
  }

  observe(sessionID: string, args: readonly string[], ok: boolean): void {
    if (!ok) return;
    const s = this.state(sessionID);
    if (args[0] === "plan" && args[1] === "add") {
      const at = args.indexOf("--status");
      if (at >= 0 && args[at + 1] === "confirmed") {
        // A confirmed plan after a closure is a new work item.
        if (s.closed) Object.assign(s, { closed: false, nudges: 0 });
        s.confirmed = true;
      }
    } else if (args[0] === "close") {
      s.closed = true;
    }
  }

  /** Text to send when a run ended with a confirmed plan and no closure, else null. A draft awaiting the user's yes is not nudged. */
  nudge(sessionID: string): string | null {
    const s = this.sessions.get(sessionID);
    if (s === undefined || !s.confirmed || s.closed || s.nudges >= this.maxNudges) return null;
    s.nudges++;
    return NUDGE;
  }
}
