import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View, useColorScheme } from "react-native";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import { Alert } from "react-native";
import { updateService } from "@/services/update.service";

const queryClient = new QueryClient();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const restoreAuth = useAuthStore((state) => state.restoreAuth);

  useEffect(() => {
    restoreAuth();
  }, [restoreAuth]);

  useEffect(() => {
    const checkUpdate = async () => {
      const latest = await updateService.checkForUpdate();

      if (!latest) return;

      Alert.alert(
        "Update Available",
        `A new version of LocalLens (${latest.version}) is available.\n\n${latest.releaseNotes}`,
        [
          {
            text: "Later",
            style: "cancel",
          },
          {
            text: "Update Now",
            onPress: async () => {
              try {
                await updateService.downloadAndInstall(latest.apkUrl);
              } catch {
                Alert.alert(
                  "Update Failed",
                  "Unable to download the update. Please try again later.",
                );
              }
            },
          },
        ],
      );
    };

    checkUpdate();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={!!user}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>

          <Stack.Protected guard={!user}>
            <Stack.Screen name="auth/login" />
            <Stack.Screen name="auth/register" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const styles = {
  loading: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
};
