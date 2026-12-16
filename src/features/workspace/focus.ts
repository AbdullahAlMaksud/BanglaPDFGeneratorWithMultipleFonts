export const defaultMinutes = { focus: 25, short: 5, long: 10 };
export type Phase = keyof typeof defaultMinutes;
export type Minutes = typeof defaultMinutes;
export const maxMinutes = { focus: 90, short: 30, long: 60 };
export const phaseNames = { focus: "Focus", short: "Short break", long: "Long break" };
export const phases = Object.keys(defaultMinutes) as Phase[];
export interface Clock {
  phase: Phase;
  round: number;
  duration: number;
  deadline: number | null;
  remaining: number;
}
const minute = 60000;

export function durations(saved?: Minutes): Minutes {
  const plan = { ...defaultMinutes };
  for (const phase of phases) {
    const n = saved?.[phase];
    if (n && Number.isInteger(n) && n >= 1 && n <= maxMinutes[phase]) plan[phase] = n;
  }
  return plan;
}

export function begin(plan: Minutes, now: number, phase: Phase = "focus", round = 1): Clock {
  const duration = plan[phase] * minute;
  return { phase, round, duration, remaining: duration, deadline: now + duration };
}
export function next(clock: Clock, plan: Minutes, now: number) {
  if (clock.phase === "focus")
    return begin(plan, now, clock.round === 4 ? "long" : "short", clock.round);
  return begin(plan, now, "focus", (clock.round % 4) + 1);
}
// Use real deadlines instead of counting callbacks. Sleeping tabs may miss multiple rounds.
export function advance(clock: Clock, plan: Minutes, now: number) {
  if (clock.deadline === null || clock.deadline > now) return clock;
  const cycle = (plan.focus * 4 + plan.short * 3 + plan.long) * minute;
  const boundary = clock.deadline + Math.floor((now - clock.deadline) / cycle) * cycle;
  let current = next(clock, plan, boundary);
  while (current.deadline !== null && current.deadline <= now)
    current = next(current, plan, current.deadline);
  return current;
}
export function remaining(clock: Clock, now: number) {
  return clock.deadline === null ? clock.remaining : Math.max(0, clock.deadline - now);
}
export function toggleClock(clock: Clock, now: number): Clock {
  if (clock.deadline === null) return { ...clock, deadline: now + clock.remaining };
  return { ...clock, remaining: remaining(clock, now), deadline: null };
}
export function formatClock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0")
  );
}
const storageKey = "prishtha:focus";
export function loadClock(): Clock | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (
      saved &&
      phases.includes(saved.phase) &&
      Number.isInteger(saved.round) &&
      saved.round >= 1 &&
      saved.round <= 4 &&
      Number.isFinite(saved.duration) &&
      saved.duration >= minute &&
      saved.duration <= 90 * minute &&
      Number.isFinite(saved.remaining) &&
      saved.remaining >= 0 &&
      saved.remaining <= saved.duration &&
      (saved.deadline === null || Number.isFinite(saved.deadline))
    )
      return saved;
  } catch {
    /* The in-memory timer remains available without session storage. */
  }
  return null;
}
export function saveClock(clock: Clock | null) {
  try {
    if (clock) sessionStorage.setItem(storageKey, JSON.stringify(clock));
    else sessionStorage.removeItem(storageKey);
  } catch {
    /* Private browsing may disable storage. */
  }
}
