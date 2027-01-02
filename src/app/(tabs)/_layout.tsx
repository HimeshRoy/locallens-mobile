import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BottomNavigation from "@/components/BottomNavigation";
import Navbar from "@/components/Navbar";
import { useTheme } from "@/hooks/use-theme";

export default function TabsLayout() {
  const colors = useTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Navbar />

        <View style={styles.content}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "fade",
              animationDuration: 180,
              contentStyle: {
                backgroundColor: colors.background,
              },
            }}
          />
        </View>

        <BottomNavigation />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
