import type { Minutes } from "../focus";
import type { SCENES, WRITING_WIDTHS } from "@/features/workspace/constants/editor";
export type Scene = keyof typeof SCENES;
export type Mode = "markdown" | "simple" | "rich";
export interface IDraft {
  id: string;
  mode: Mode;
  title: string;
  text: string;
  rich?: string;
  updated: number;
}
export interface IPreferences {
  theme: string;
  sound: string;
  scene: Scene;
  font: string;
  size: number;
  alignTitle?: boolean;
  writingWidth: keyof typeof WRITING_WIDTHS;
  minutes?: Minutes;
  collapsed?: Partial<Record<Mode, boolean>>;
}
