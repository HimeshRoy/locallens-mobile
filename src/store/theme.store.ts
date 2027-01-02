import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

export type ThemePreference = "system" | "light" | "dark";

interface ThemeState {
     preference: ThemePreference;
     isHydrated: boolean;
     setPreference: (preference: ThemePreference) => Promise<void>;
     restoreTheme: () => Promise<void>;
}

const THEME_KEY = "locallens_theme_preference";

export const useThemeStore = create<ThemeState>((set) => ({
     preference: "system",
     isHydrated: false,

     setPreference: async (preference) => {
          set({ preference });
          try {
               await SecureStore.setItemAsync(THEME_KEY, preference);
          } catch {
               // Ignore storage write failure
          }
     },

     restoreTheme: async () => {
          try {
               const saved = await SecureStore.getItemAsync(THEME_KEY);
               if (saved === "system" || saved === "light" || saved === "dark") {
                    set({ preference: saved, isHydrated: true });
                    return;
               }
               set({ preference: "system", isHydrated: true });
          } catch {
               set({ preference: "system", isHydrated: true });
          }
     },
}));
