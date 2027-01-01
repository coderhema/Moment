import { defineTheme } from "@astryxdesign/core/theme";
import { themePalette } from "@astryxdesign/core/palette";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const momentTheme = defineTheme({
  name: "moment",
  extends: neutralTheme,
  palette: themePalette({ accent: "#7651b8" }),
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: { family: "var(--font-moment)", fallbacks: "-apple-system, system-ui, sans-serif" },
    heading: { weight: "semibold", weights: { 1: "bold", 2: "bold" } },
  },
  radius: { base: 5, multiplier: 1.2 },
  motion: { fast: 175, medium: 410, slow: 650, ratio: 0.75 },
  tokens: {
    '--radius-chat': '42px',
    "--color-background-body": ["#f4f0fa", "#130e1d"],
    "--color-background-surface": ["#fffdff", "#1d162a"],
    "--color-background-card": ["#fffdff", "#211830"],
    "--color-background-popover": ["#fffdff", "#251a35"]
  },
});
