import { describe, expect, it, vi, afterEach } from "vitest";
import {
  advance,
  begin,
  defaultMinutes as plan,
  durations,
  formatClock,
  loadClock,
  next,
  remaining,
  saveClock,
  toggleClock,
} from "../focus";
const min = 60000;
afterEach(() => vi.unstubAllGlobals());
describe("Focus mode", () => {
  it("runs four rounds with a long fourth break then repeats", () => {
    const start = begin(plan, 0);
    expect(advance(start, plan, 25 * min - 1)).toBe(start);
    expect(advance(start, plan, 25 * min)).toMatchObject({ phase: "short", round: 1 });
    expect(advance(start, plan, 30 * min)).toMatchObject({ phase: "focus", round: 2 });
    expect(advance(start, plan, 115 * min)).toMatchObject({ phase: "long", round: 4 });
    expect(advance(start, plan, 125 * min)).toMatchObject({ phase: "focus", round: 1 });
  });
  it("handles background gaps and custom intervals without drift", () => {
    const custom = { focus: 2, short: 1, long: 4 };
    const clock = advance(begin(custom, 0), custom, (15000 + 12) * min);
    expect(clock).toMatchObject({ phase: "long", round: 4, deadline: 15015 * min });
    expect(formatClock(remaining(clock, (15000 + 12) * min + 500))).toBe("03:00");
    expect(next(clock, custom, 4000)).toEqual(begin(custom, 4000));
  });
  it("freezes the remaining duration and resumes from now", () => {
    const paused = toggleClock(begin(plan, 0), 90000);
    expect(formatClock(remaining(paused, 99 * min))).toBe("23:30");
    expect(advance(paused, plan, 50 * min)).toBe(paused);
    expect(toggleClock(paused, 50 * min).deadline).toBe(73.5 * min);
  });
  it("restores a tab and handles missing or invalid data", () => {
    let value: string | null = "bad";
    vi.stubGlobal("sessionStorage", {
      getItem: () => value,
      setItem: (_: string, v: string) => {
        value = v;
      },
      removeItem: () => {
        value = null;
      },
    });
    expect(loadClock()).toBeNull();
    saveClock(begin(plan, 50));
    expect(loadClock()).toEqual(begin(plan, 50));
    saveClock(null);
    expect(loadClock()).toBeNull();
    expect(durations({ focus: 0, short: -1, long: 400 })).toEqual(plan);
  });
});
