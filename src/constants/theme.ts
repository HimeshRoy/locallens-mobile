import "@/global.css";
import { Platform } from "react-native";

export const Colors = {
  light: {
    // Legacy keys (kept for compatibility with existing components)
    text: "#0A0A0A",
    background: "#FFFFFF",
    backgroundElement: "#F5F5F5",
    backgroundSelected: "#EAEAEA",
    textSecondary: "#6B6B6B",
    brandLogo: "#1D4ED8",

    // Monochrome design tokens
    surface: "#F6F6F6",
    surfaceElevated: "#FFFFFF",
    surfacePressed: "#ECECEC",
    textMuted: "#8E8E93",
    border: "#EAEAEA",
    borderStrong: "#D4D4D8",

    // High-contrast monochrome accents (inverted CTAs)
    accent: "#0A0A0A",
    accentText: "#FFFFFF",
    accentSubtle: "#F2F2F2",

    // Icons & navigation
    icon: "#0A0A0A",
    iconMuted: "#8E8E93",
    tabBar: "#FFFFFF",
    tabBarBorder: "#EAEAEA",

    // Overlays & loading
    overlay: "rgba(0, 0, 0, 0.35)",
    glass: "rgba(10, 10, 10, 0.72)",
    glassText: "#FFFFFF",
    skeleton: "#EFEFEF",

    // Minimal semantic states (hearts, errors, verified/open)
    danger: "#EF4444",
    dangerSubtle: "rgba(239, 68, 68, 0.10)",
    success: "#10B981",
    successSubtle: "rgba(16, 185, 129, 0.12)",
    warning: "#F59E0B",
  },
  dark: {
    // Legacy keys
    text: "#FAFAFA",
    background: "#000000",
    backgroundElement: "#141414",
    backgroundSelected: "#222222",
    textSecondary: "#A1A1AA",
    brandLogo: "#FFFFFF",

    // Monochrome design tokens (OLED true black)
    surface: "#111111",
    surfaceElevated: "#181818",
    surfacePressed: "#222222",
    textMuted: "#71717A",
    border: "#202022",
    borderStrong: "#323236",

    // High-contrast monochrome accents (inverted CTAs)
    accent: "#FFFFFF",
    accentText: "#0A0A0A",
    accentSubtle: "#1C1C1E",

    // Icons & navigation
    icon: "#FAFAFA",
    iconMuted: "#71717A",
    tabBar: "#000000",
    tabBarBorder: "#1E1E20",

    // Overlays & loading
    overlay: "rgba(0, 0, 0, 0.68)",
    glass: "rgba(20, 20, 20, 0.78)",
    glassText: "#FAFAFA",
    skeleton: "#1A1A1C",

    // Minimal semantic states
    danger: "#F87171",
    dangerSubtle: "rgba(248, 113, 113, 0.14)",
    success: "#34D399",
    successSubtle: "rgba(52, 211, 153, 0.14)",
    warning: "#FBBF24",
  },
} as const;

export type ThemeMode = "light" | "dark";
export type ThemeColors = (typeof Colors)[ThemeMode];
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "sans-serif",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 56, android: 64 }) ?? 60;
export const MaxContentWidth = 800;
