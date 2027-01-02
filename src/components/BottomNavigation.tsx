import { usePathname, useRouter } from "expo-router";
import { Home, Plus, Search, Sparkles, User } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

const mainTabs = [
  {
    route: "/(tabs)",
    match: "/",
    label: "Home",
    icon: Home,
  },
  {
    route: "/(tabs)/search",
    match: "/search",
    label: "Search",
    icon: Search,
  },
  {
    route: "/(tabs)/ai",
    match: "/ai",
    label: "AI",
    icon: Sparkles,
  },
  {
    route: "/(tabs)/profile",
    match: "/profile",
    label: "Profile",
    icon: User,
  },
] as const;

export default function BottomNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [trackWidth, setTrackWidth] = useState(0);
  const initializedRef = useRef(false);

  const isAddActive = pathname.startsWith("/add");

  const activeIndex = isAddActive
    ? -1
    : mainTabs.findIndex((tab) =>
        tab.match === "/"
          ? pathname === "/" ||
            pathname === "/(tabs)" ||
            pathname === "/index"
          : pathname.startsWith(tab.match),
      );

  const activeBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const activeFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const slotWidth = trackWidth > 0 ? trackWidth / mainTabs.length : 0;

  const translateX = useRef(new Animated.Value(0)).current;
  const indicatorOpacity = useRef(new Animated.Value(0)).current;
  const indicatorScale = useRef(new Animated.Value(0.92)).current;
  const addRotate = useRef(new Animated.Value(isAddActive ? 1 : 0)).current;
  const addPressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (slotWidth === 0) return;

    if (activeIndex >= 0) {
      const targetX = activeIndex * slotWidth;

      if (!initializedRef.current) {
        initializedRef.current = true;
        translateX.setValue(targetX);
        indicatorOpacity.setValue(1);
        indicatorScale.setValue(1);
        return;
      }

      Animated.parallel([
        Animated.spring(translateX, {
          toValue: targetX,
          stiffness: 320,
          damping: 26,
          mass: 0.9,
          useNativeDriver: true,
        }),
        Animated.timing(indicatorOpacity, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.spring(indicatorScale, {
          toValue: 1,
          stiffness: 300,
          damping: 24,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(indicatorOpacity, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(indicatorScale, {
          toValue: 0.85,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [activeIndex, slotWidth, translateX, indicatorOpacity, indicatorScale]);

  useEffect(() => {
    Animated.spring(addRotate, {
      toValue: isAddActive ? 1 : 0,
      stiffness: 280,
      damping: 22,
      useNativeDriver: true,
    }).start();
  }, [isAddActive, addRotate]);

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (Math.abs(width - trackWidth) > 0.5) {
      setTrackWidth(width);
    }
  };

  const handleAddPress = () => {
    if (isAddActive) {
      router.replace("/(tabs)");
    } else {
      router.replace("/(tabs)/add");
    }
  };

  const addIconRotation = addRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "45deg"],
  });

  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.background,
          paddingBottom: bottomPadding,
        },
      ]}
    >
      <View style={styles.dockRow}>
        {/* 4-Tab Floating Pill with Gliding Capsule */}
        <View
          style={[
            styles.pillShell,
            {
              backgroundColor: isDark ? colors.surface : colors.surfaceElevated,
              borderColor: colors.border,
              shadowOpacity: isDark ? 0.45 : 0.08,
            },
          ]}
        >
          <View style={styles.pillTrack} onLayout={handleTrackLayout}>
            {slotWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.activeCapsule,
                  {
                    width: slotWidth,
                    backgroundColor: activeBg,
                    opacity: indicatorOpacity,
                    transform: [{ translateX }, { scale: indicatorScale }],
                  },
                ]}
              />
            )}

            {mainTabs.map((tab, index) => {
              const isActive = index === activeIndex;

              return (
                <TabItem
                  key={tab.route}
                  label={tab.label}
                  Icon={tab.icon}
                  isActive={isActive}
                  activeColor={activeFg}
                  inactiveColor={colors.iconMuted}
                  onPress={() => {
                    if (!isActive) {
                      router.replace(tab.route as any);
                    }
                  }}
                />
              );
            })}
          </View>
        </View>

        {/* Detached Add Place FAB */}
        <Animated.View style={{ transform: [{ scale: addPressScale }] }}>
          <Pressable
            onPress={handleAddPress}
            onPressIn={() => {
              Animated.spring(addPressScale, {
                toValue: 0.9,
                stiffness: 420,
                damping: 22,
                useNativeDriver: true,
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(addPressScale, {
                toValue: 1,
                stiffness: 320,
                damping: 18,
                useNativeDriver: true,
              }).start();
            }}
            accessibilityRole="tab"
            accessibilityLabel={isAddActive ? "Close Add Place" : "Add Place"}
            accessibilityState={{ selected: isAddActive }}
            style={[
              styles.addFab,
              {
                backgroundColor: isAddActive
                  ? isDark
                    ? colors.surface
                    : colors.surfaceElevated
                  : activeBg,
                borderColor: activeBg,
                borderWidth: isAddActive ? 1.5 : 0,
                shadowOpacity: isDark ? 0.45 : 0.14,
              },
            ]}
          >
            <Animated.View style={{ transform: [{ rotate: addIconRotation }] }}>
              <Plus
                size={23}
                strokeWidth={2.4}
                color={isAddActive ? activeBg : activeFg}
              />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

interface TabItemProps {
  label: string;
  Icon: typeof Home;
  isActive: boolean;
  activeColor: string;
  inactiveColor: string;
  onPress: () => void;
}

function TabItem({
  label,
  Icon,
  isActive,
  activeColor,
  inactiveColor,
  onPress,
}: TabItemProps) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        Animated.spring(scale, {
          toValue: 0.9,
          stiffness: 420,
          damping: 22,
          useNativeDriver: true,
        }).start();
      }}
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: 1,
          stiffness: 320,
          damping: 18,
          useNativeDriver: true,
        }).start();
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive }}
      style={styles.tabPressable}
    >
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        <Icon
          size={22}
          strokeWidth={isActive ? 2.3 : 1.85}
          color={isActive ? activeColor : inactiveColor}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  dockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pillShell: {
    flex: 1,
    height: 58,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 6,
  },
  pillTrack: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  activeCapsule: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 25,
  },
  tabPressable: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  addFab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 7,
  },
});
