export type Mode = "markdown" | "simple" | "rich";
export interface IDraft {
  id: string;
  mode: Mode;
  title: string;
  text: string;
  rich?: string;
  updated: number;
}
export type Bar = "full" | "compact" | "hidden";
export interface IPreferences {
  theme: string;
  sound: string;
  scenery: boolean;
  font: string;
  size: number;
  bar: Bar;
}
