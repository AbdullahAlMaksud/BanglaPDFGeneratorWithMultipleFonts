import { useEffect, useState } from "react";
import { Maximize, Minimize, Square, Ban, Check } from "lucide-react";
import { Scenery } from "@/features/workspace/scenery";
import { FONTS, THEMES, SCENES } from "@/features/workspace/constants/editor";
import type { IPreferences, Scene } from "@/features/workspace/types/document";

interface ISettingsProps {
  preferences: IPreferences;
  settings: (change: Partial<IPreferences>) => void;
  offline: boolean;
}
export function Settings({ preferences: p, settings, offline }: ISettingsProps) {
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const update = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return (
    <>
      <div className="title-settings">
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
      <div className="appearance">
        <header>
          <strong>Color theme</strong>
          <div className="paper-presets">
            <button
              className="pure"
              aria-pressed={p.theme === "amoled-dark" && p.scene === "none"}
              onClick={() => settings({ theme: "amoled-dark", scene: "none" })}
            >
              <Square fill="black" /> AMOLED
            </button>
            <button
              className="pure"
              aria-pressed={p.theme === "white-light" && p.scene === "none"}
              onClick={() => settings({ theme: "white-light", scene: "none" })}
            >
              <Square fill="white" />
              Plain white
            </button>
          </div>
        </header>
        <div className="swatches" role="group" aria-label="Color theme">
          {Object.entries(THEMES).map(([theme, name]) => (
            <button
              key={theme}
              aria-pressed={theme === p.theme}
              onClick={() => settings({ theme })}
            >
              <span
                data-theme={theme}
                className={theme.endsWith("-dark") ? "swatch dark" : "swatch"}
                aria-hidden="true"
              >
                {theme === p.theme ? <Check /> : "Aa"}
              </span>
              {name}
            </button>
          ))}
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

      <label>
        Writing font
        <select value={p.font} onChange={(e) => settings({ font: e.target.value })}>
          {Object.entries(FONTS).map(([key, value]) => (
            <option key={key} value={value}>
              {key}
            </option>
          ))}
        </select>
      </label>
      <label>
        Font size · {p.size}px
        <input
          type="range"
          min={16}
          max={32}
          value={p.size}
          onChange={(e) => settings({ size: Number(e.target.value) })}
        />
      </label>
      <label>
        Typing sound
        <select value={p.sound} onChange={(e) => settings({ sound: e.target.value })}>
          <option value="">Off</option>
          <option value="default">Typewriter</option>
          <option value="mechanical">Mechanical</option>
          <option value="digital">Digital</option>
          <option value="bubble">Bubble</option>
        </select>
      </label>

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
