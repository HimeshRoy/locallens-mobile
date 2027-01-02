import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  usePathname,
  useRootNavigationState,
  useRouter,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useAuthStore } from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";

const queryClient = new QueryClient();

export default function RootLayout() {
  const { colors, isDark } = useAppTheme();
  const router = useRouter();
  const pathname = usePathname();
  const navigationState = useRootNavigationState();

  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const restoreAuth = useAuthStore((state) => state.restoreAuth);
  const restoreTheme = useThemeStore((state) => state.restoreTheme);

  const isNavigationReady = !isLoading && Boolean(navigationState?.key);
  usePushNotifications(isNavigationReady);

  useEffect(() => {
    restoreAuth();
    restoreTheme();
  }, [restoreAuth, restoreTheme]);

  useEffect(() => {
    if (isLoading || !navigationState?.key) return;

    const inAuthGroup = pathname.startsWith("/auth");

    if (!user && !inAuthGroup) {
      router.replace("/auth/login");
    } else if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isLoading, user, pathname, navigationState?.key, router]);

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [isDark, colors]);

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <StatusBar style={isDark ? "light" : "dark"} />
          <ActivityIndicator size="large" color={colors.text} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style={isDark ? "light" : "dark"} />
          <Stack
            initialRouteName={user ? "(tabs)" : "auth/login"}
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth/login" />
            <Stack.Screen name="auth/register" />
          </Stack>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
