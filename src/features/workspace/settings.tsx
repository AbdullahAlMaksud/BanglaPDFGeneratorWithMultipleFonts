import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { FONTS, THEMES } from "@/features/workspace/constants/editor";
import type { IPreferences } from "@/features/workspace/types/document";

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
      <label>
        Theme
        <select value={p.theme} onChange={(e) => settings({ theme: e.target.value })}>
          {Object.entries(THEMES).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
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
      <label className="row">
        Landscape
        <input
          type="checkbox"
          checked={p.scenery}
          onChange={(e) => settings({ scenery: e.target.checked })}
        />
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
      <p>Ctrl / ⌘ + Shift + H hides or restores the toolbar.</p>
      <p role="status">{offline ? "Ready to write offline" : "Offline cache not ready"}</p>
    </>
  );
}
