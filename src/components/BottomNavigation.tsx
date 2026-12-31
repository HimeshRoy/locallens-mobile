import { usePathname, useRouter } from "expo-router";
import {
  Home,
  Search,
  Plus,
  Sparkles,
  User,
} from "lucide-react-native";
import {
  Pressable,
  StyleSheet,
  View,
} from "react-native";

const navItems = [
  {
    route: "/(tabs)",
    icon: Home,
  },
  {
    route: "/(tabs)/search",
    icon: Search,
  },
  {
    route: "/(tabs)/add",
    icon: Plus,
  },
  {
    route: "/(tabs)/ai",
    icon: Sparkles,
  },
  {
    route: "/(tabs)/profile",
    icon: User,
  },
];

export default function BottomNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View style={styles.container}>
      <View style={styles.navigation}>
        {navItems.map((item) => {
          const Icon = item.icon;

          const isActive =
            item.route === "/(tabs)"
              ? pathname === "/"
              : pathname.includes(
                  item.route.replace("/(tabs)", ""),
                );

          return (
            <Pressable
              key={item.route}
              onPress={() => router.push(item.route as any)}
              style={[
                styles.navButton,
                isActive && styles.activeButton,
              ]}
            >
              <Icon
                size={22}
                strokeWidth={2}
                color={
                  isActive ? "#ffffff" : "#71717a"
                }
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 20,
    alignItems: "center",
    zIndex: 50,
  },

  navigation: {
    width: "100%",
    maxWidth: 420,
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },

  navButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },

  activeButton: {
    backgroundColor: "#2563eb",
    shadowColor: "#2563eb",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
});