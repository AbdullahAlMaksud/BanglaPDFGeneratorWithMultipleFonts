import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  Coffee,
  GripVertical,
  Minus,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  X,
} from "lucide-react";
import {
  advance,
  begin,
  formatClock,
  next,
  phaseNames,
  remaining,
  toggleClock,
  type Clock,
  type Minutes,
} from "./focus";

interface Props {
  clock: Clock;
  plan: Minutes;
  setClock: Dispatch<SetStateAction<Clock | null>>;
}
export function FocusTimer({ clock, plan, setClock }: Props) {
  const [now, setNow] = useState(() => Date.now());
  const [small, setSmall] = useState(false);
  const [position, move] = useState<{ x: number; y: number }>();
  const widget = useRef<HTMLElement>(null);
  const offset = useRef<{ x: number; y: number } | null>(null);
  const { focus, short, long } = plan;
  const paused = clock.deadline === null;
  useEffect(() => {
    if (paused) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (clock.deadline !== null && time >= clock.deadline)
        setClock((previous) => (previous ? advance(previous, { focus, short, long }, time) : null));
    }
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [clock, focus, short, long, paused, setClock]);
  const ms = Math.min(clock.duration, remaining(clock, now));
  const fill = { transform: "scaleX(" + (1 - ms / clock.duration) + ")" };
  const stamp = formatClock(ms);
  const label = phaseNames[clock.phase];
  const Icon = clock.phase === "focus" ? Timer : Coffee;
  const count = clock.phase === "focus" ? clock.round - 1 : clock.round;
  function action(type: "reset" | "skip" | "toggle") {
    const time = Date.now();
    setNow(time);
    const current = advance(clock, plan, time);
    if (type === "toggle") setClock(toggleClock(current, time));
    else {
      const state =
        type === "reset"
          ? begin(plan, time, current.phase, current.round)
          : next(current, plan, time);
      setClock(paused ? toggleClock(state, time) : state);
    }
  }
  function place(x: number, y: number) {
    const bounds = widget.current!.getBoundingClientRect();
    move({
      x: Math.max(8, Math.min(x, innerWidth - bounds.width - 8)),
      y: Math.max(8, Math.min(y, innerHeight - bounds.height - 8)),
    });
  }
  return (
    <aside
      aria-label="Focus timer"
      className={"focus-clock" + (small ? " mini" : "")}
      ref={widget}
      data-phase={clock.phase}
      data-paused={paused}
      style={
        position
          ? {
              left: "min(" + position.x + "px, 100% - var(--clock-width) - 8px)",
              top: "min(" + position.y + "px, 100% - var(--clock-height) - 8px)",
            }
          : undefined
      }
    >
      {small && <div className="clock-fill" aria-hidden="true" style={fill} />}
      <div className="clock-row">
        <button
          className="move-timer"
          title="Drag to move, or use arrow keys"
          aria-label="Move timer"
          onPointerDown={(e) => {
            const rect = widget.current!.getBoundingClientRect();
            offset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onLostPointerCapture={() => {
            offset.current = null;
          }}
          onPointerMove={(e) => {
            if (offset.current) place(e.clientX - offset.current.x, e.clientY - offset.current.y);
          }}
          onKeyDown={(e) => {
            if (!e.key.startsWith("Arrow")) return;
            e.preventDefault();
            const rect = widget.current!.getBoundingClientRect();
            place(
              rect.x + (e.key === "ArrowLeft" ? -20 : e.key === "ArrowRight" ? 20 : 0),
              rect.y + (e.key === "ArrowUp" ? -20 : e.key === "ArrowDown" ? 20 : 0)
            );
          }}
        >
          <GripVertical />
        </button>
        <button
          aria-label={small ? "Expand timer" : "Minimize timer"}
          className="phase"
          onClick={() => setSmall(!small)}
          title={small ? "Expand timer" : "Minimize timer"}
        >
          <Icon />
          {small ? (
            <span role="timer">{stamp}</span>
          ) : (
            <span aria-live="polite">{paused ? "Paused" : label}</span>
          )}
        </button>
        {small ? (
          <button aria-label={paused ? "Resume" : "Pause"} onClick={() => action("toggle")}>
            {paused ? <Play /> : <Pause />}
          </button>
        ) : (
          <>
            <button aria-label="Collapse timer" title="Minimize" onClick={() => setSmall(true)}>
              <Minus />
            </button>
            <button
              aria-label="End focus mode"
              title="End focus mode"
              onClick={() => setClock(null)}
            >
              <X />
            </button>
          </>
        )}
      </div>
      {!small && (
        <>
          <div className="clock-face">
            <span role="timer" aria-label={label + " time remaining"}>
              {stamp}
            </span>
            <div className="clock-rounds">
              <span>
                {paused ? label + " · " : ""}
                {clock.round} / 4
              </span>
              <div aria-hidden="true">
                {[1, 2, 3, 4].map((n) => (
                  <i key={n} data-lit={n <= count} data-active={n === clock.round} />
                ))}
              </div>
            </div>
          </div>
          <div className="clock-track">
            <div style={fill} />
          </div>
          <div className="clock-controls">
            <button
              onClick={() => action("reset")}
              title="Reset interval"
              aria-label="Reset interval"
            >
              <RotateCcw />
            </button>
            <button className="play-timer" onClick={() => action("toggle")}>
              {paused ? <Play /> : <Pause />}
              {paused ? "Resume" : "Pause"}
            </button>
            <button onClick={() => action("skip")} title="Skip interval" aria-label="Skip interval">
              <SkipForward />
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
