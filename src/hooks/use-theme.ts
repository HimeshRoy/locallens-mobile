import { Colors, type ThemeColors, type ThemeMode } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useThemeStore, type ThemePreference } from "@/store/theme.store";

export function useResolvedColorScheme(): ThemeMode {
  const systemScheme = useColorScheme();
  const preference = useThemeStore((state) => state.preference);

  if (preference === "light" || preference === "dark") {
    return preference;
  }

  return systemScheme === "dark" ? "dark" : "light";
}

export function useTheme(): ThemeColors {
  const mode = useResolvedColorScheme();
  return Colors[mode];
}

export function useAppTheme(): {
  colors: ThemeColors;
  mode: ThemeMode;
  isDark: boolean;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => Promise<void>;
} {
  const mode = useResolvedColorScheme();
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);

  return {
    colors: Colors[mode],
    mode,
    isDark: mode === "dark",
    preference,
    setPreference,
  };
}
