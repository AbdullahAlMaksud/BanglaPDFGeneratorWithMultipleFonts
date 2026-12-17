export const MODES = { simple: "Plain text", markdown: "Markdown", rich: "Rich text" };
export const WRITING_WIDTHS = { narrow: "Narrow", default: "Default", wide: "Wide" };
export const THEMES = {
  "amoled-dark": "AMOLED",
  "default-light": "Mist",
  "sepia-light": "Parchment",
  "sakura-light": "Sakura",
  "sky-light": "Sky",
  "lilac-light": "Lilac",
  "mint-light": "Mint",
  "white-light": "White",
  "default-dark": "Ink",
  "nord-dark": "Nord",
  "ocean-dark": "Ocean",
  "forest-dark": "Forest",
  "plum-dark": "Plum",
};
export function themeChange(theme: string) {
  return theme === "amoled-dark" ? { theme, scene: "none" as const } : { theme };
}
export const SCENES = {
  none: "None",
  lake: "Lake",
  coast: "Coast",
  dunes: "Dunes",
  meadow: "Meadow",
  skyline: "City lights",
  jungle: "Jungle",
  fireflies: "Fireflies",
  sky: "Sky",
} as const;
export const FONTS = {
  Serif: '"Lora Variable", "Bangla Serif", serif',
  Sans: '"DM Sans Variable", "Bangla Sans", sans-serif',
  Mono: 'Consolas, "Bangla Sans", monospace',
};
