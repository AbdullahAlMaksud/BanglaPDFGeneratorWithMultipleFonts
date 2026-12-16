import { useEffect, useState } from "react";
import {
  Maximize,
  Minimize,
  Square,
  Ban,
  Check,
  Timer,
  ChevronDown,
  Play,
  Moon,
} from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { defaultMinutes, durations, phases, phaseNames, maxMinutes } from "./focus";
import { Scenery } from "@/features/workspace/scenery";
import {
  FONTS,
  THEMES,
  SCENES,
  WRITING_WIDTHS,
  themeChange,
} from "@/features/workspace/constants/editor";
import type { IPreferences, Scene } from "@/features/workspace/types/document";

interface ISettingsProps {
  preferences: IPreferences;
  settings: (change: Partial<IPreferences>) => void;
  offline: boolean;
  active: boolean;
  toggleFocus: () => void;
}
function SettingSelect({
  name,
  value,
  change,
  options,
}: {
  name: string;
  value: string;
  change: (v: string) => void;
  options: Record<string, string>;
}) {
  // A native modal makes portals outside the dialog inert.
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div className="setting-field" ref={setContainer}>
      <span>{name}</span>
      <Select value={value} onValueChange={change}>
        <SelectTrigger aria-label={name}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent container={container} collisionPadding={12} sideOffset={3}>
          {Object.entries(options).map(([id, label]) => (
            <SelectItem key={id} value={id}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
function SettingSlider({
  name,
  value,
  change,
  min = 1,
  max,
  unit = " min",
}: {
  name: string;
  value: number;
  change: (v: number) => void;
  min?: number;
  max: number;
  unit?: string;
}) {
  return (
    <div className="setting-field">
      <div className="row">
        <span>{name}</span>
        <span className="range-value">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        min={min}
        max={max}
        step={1}
        value={[value]}
        aria-label={name}
        aria-valuetext={value + unit}
        onValueChange={([n]) => change(n)}
      />
    </div>
  );
}
export function Settings({
  preferences: p,
  settings,
  offline,
  active,
  toggleFocus,
}: ISettingsProps) {
  const plan = durations(p.minutes);
  const [expanded, expand] = useState(false);
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const update = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return (
    <>
      <div className="focus-options">
        <div className="focus-heading">
          <button
            aria-label="Focus mode"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            <Timer />
            <span>
              Focus mode
              <small>
                {plan.focus} · {plan.short} · {plan.long} min
              </small>
            </span>
            <ChevronDown />
          </button>
          <button
            className="primary"
            aria-label={active ? "End focus mode" : "Start focus mode"}
            onClick={toggleFocus}
          >
            {active ? <Square /> : <Play />}
            {active ? "End" : "Start"}
          </button>
        </div>
        {expanded && (
          <>
            <p>
              Short breaks follow each writing round. Every fourth round ends with a long break. The
              next interval starts automatically.
            </p>
            {phases.map((phase) => (
              <SettingSlider
                key={phase}
                name={phaseNames[phase]}
                value={plan[phase]}
                max={maxMinutes[phase]}
                change={(v) => settings({ minutes: { ...plan, [phase]: v } })}
              />
            ))}
            {active && <p>Changes apply on reset or when the next interval starts.</p>}
            <button className="restore-time" onClick={() => settings({ minutes: defaultMinutes })}>
              Restore 25 · 5 · 10
            </button>
          </>
        )}
      </div>
      <div className="layout-setting">
        <strong>Title position</strong>
        <div className="choices" role="group" aria-label="Title position">
          <button aria-pressed={!p.alignTitle} onClick={() => settings({ alignTitle: false })}>
            Beside logo
          </button>
          <button aria-pressed={!!p.alignTitle} onClick={() => settings({ alignTitle: true })}>
            Align with text
          </button>
        </div>
      </div>
      <div className="layout-setting">
        <strong>Writing area width</strong>
        <div className="choices" role="group" aria-label="Writing area width">
          {(Object.keys(WRITING_WIDTHS) as IPreferences["writingWidth"][]).map((writingWidth) => (
            <button
              key={writingWidth}
              aria-pressed={p.writingWidth === writingWidth}
              onClick={() => settings({ writingWidth })}
            >
              {WRITING_WIDTHS[writingWidth]}
            </button>
          ))}
        </div>
      </div>
      <div className="appearance">
        <header>
          <strong>Color theme</strong>
          <button
            className="pure"
            aria-pressed={p.theme === "white-light" && p.scene === "none"}
            onClick={() => settings({ theme: "white-light", scene: "none" })}
          >
            <Square fill="white" />
            Plain white
          </button>
        </header>
        <div className="swatches" role="group" aria-label="Color theme">
          {Object.entries(THEMES).map(([theme, name]) => {
            const black = theme === "amoled-dark";
            const selected = theme === p.theme;
            return (
              <button
                key={theme}
                aria-pressed={selected}
                aria-label={name}
                title={black ? "Pure black without a background image" : undefined}
                onClick={() => settings(themeChange(theme))}
              >
                <span
                  data-theme={theme}
                  className={theme.endsWith("-dark") ? "swatch dark" : "swatch"}
                  aria-hidden="true"
                >
                  {black ? (
                    <>
                      <Moon />
                      {name}
                      <span>Pure black</span>
                    </>
                  ) : (
                    !selected && "Aa"
                  )}
                  {selected && <Check />}
                </span>
                {!black && name}
              </button>
            );
          })}
        </div>
        <strong>Vector background</strong>
        <div className="scenes" role="group" aria-label="Vector background">
          {(Object.keys(SCENES) as Scene[]).map((scene) => (
            <button
              key={scene}
              aria-pressed={p.scene === scene}
              onClick={() => settings({ scene })}
            >
              <span className="thumbnail">
                {scene === "none" ? <Ban /> : <Scenery scene={scene} />}
              </span>
              {SCENES[scene]}
            </button>
          ))}
        </div>
      </div>

      <SettingSelect
        name="Writing font"
        value={
          Object.keys(FONTS).find((key) => FONTS[key as keyof typeof FONTS] === p.font) ?? "Serif"
        }
        change={(v) => settings({ font: FONTS[v as keyof typeof FONTS] })}
        options={{ Serif: "Serif", Sans: "Sans", Mono: "Mono" }}
      />
      <SettingSlider
        name="Font size"
        value={p.size}
        min={16}
        max={32}
        unit="px"
        change={(size) => settings({ size })}
      />
      <SettingSelect
        name="Typing sound"
        value={p.sound || "off"}
        change={(sound) => settings({ sound: sound === "off" ? "" : sound })}
        options={{
          off: "Off",
          default: "Typewriter",
          mechanical: "Mechanical",
          digital: "Digital",
          bubble: "Bubble",
        }}
      />

      {document.fullscreenEnabled && (
        <button
          className="wide"
          onClick={async () => {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
          }}
        >
          {fullscreen ? (
            <>
              <Minimize />
              Exit fullscreen
            </>
          ) : (
            <>
              <Maximize />
              Enter fullscreen
            </>
          )}
        </button>
      )}
      <p>Ctrl / ⌘ + Shift + H opens or closes the main menu.</p>
      <p role="status">{offline ? "Ready to write offline" : "Offline cache not ready"}</p>
    </>
  );
}
