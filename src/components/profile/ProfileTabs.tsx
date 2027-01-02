import { Folder, Heart, MapPin, Star } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const ANIM_DURATION = 220;
const ANIM_EASING = Easing.out(Easing.cubic);

export type ProfileTab = "reviews" | "collections" | "saved" | "places";

interface ProfileTabsProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  isOwner?: boolean;
}

const tabs = [
  { key: "reviews" as const, label: "Reviews", icon: Star },
  { key: "collections" as const, label: "Collections", icon: Folder },
  { key: "saved" as const, label: "Saved", icon: Heart },
  { key: "places" as const, label: "Places", icon: MapPin },
];

export default function ProfileTabs({
  activeTab,
  onTabChange,
  isOwner = true,
}: ProfileTabsProps) {
  const { colors, isDark } = useAppTheme();
  const [innerWidth, setInnerWidth] = useState(0);
  const initializedRef = useRef(false);

  const activeBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const activeFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const visibleTabs = isOwner
    ? tabs
    : tabs.filter((tab) => tab.key !== "saved");

  const activeIndex = Math.max(
    0,
    visibleTabs.findIndex((tab) => tab.key === activeTab),
  );

  const activeRatio = visibleTabs.length === 3 ? 0.46 : 0.42;
  const activeWidth = innerWidth > 0 ? innerWidth * activeRatio : 0;
  const inactiveWidth =
    innerWidth > 0 && visibleTabs.length > 1
      ? (innerWidth - activeWidth) / (visibleTabs.length - 1)
      : 0;

  const pillTranslateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (innerWidth === 0) return;

    const targetX = activeIndex * inactiveWidth;

    if (!initializedRef.current) {
      initializedRef.current = true;
      pillTranslateX.setValue(targetX);
      return;
    }

    Animated.timing(pillTranslateX, {
      toValue: targetX,
      duration: ANIM_DURATION,
      easing: ANIM_EASING,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, inactiveWidth, innerWidth, pillTranslateX]);

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.width;
    if (Math.abs(measured - innerWidth) > 0.5) {
      setInnerWidth(measured);
    }
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.trackInner} onLayout={handleTrackLayout}>
          {activeWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glidingPill,
                {
                  width: activeWidth,
                  backgroundColor: activeBg,
                  shadowOpacity: isDark ? 0.22 : 0.12,
                  transform: [{ translateX: pillTranslateX }],
                },
              ]}
            />
          ) : null}

          {visibleTabs.map((tab) => (
            <MorphTabItem
              key={tab.key}
              label={tab.label}
              Icon={tab.icon}
              isActive={activeTab === tab.key}
              activeWidth={activeWidth}
              inactiveWidth={inactiveWidth}
              activeFg={activeFg}
              inactiveFg={colors.iconMuted}
              onPress={() => {
                if (activeTab !== tab.key) {
                  onTabChange(tab.key);
                }
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

interface MorphTabItemProps {
  label: string;
  Icon: typeof Star;
  isActive: boolean;
  activeWidth: number;
  inactiveWidth: number;
  activeFg: string;
  inactiveFg: string;
  onPress: () => void;
}

function MorphTabItem({
  label,
  Icon,
  isActive,
  activeWidth,
  inactiveWidth,
  activeFg,
  inactiveFg,
  onPress,
}: MorphTabItemProps) {
  const progress = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: isActive ? 1 : 0,
      duration: ANIM_DURATION,
      easing: ANIM_EASING,
      useNativeDriver: false,
    }).start();
  }, [isActive, progress]);

  const animatedWidth =
    activeWidth > 0
      ? progress.interpolate({
          inputRange: [0, 1],
          outputRange: [inactiveWidth, activeWidth],
          extrapolate: "clamp",
        })
      : undefined;

  const labelMaxWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 92],
    extrapolate: "clamp",
  });

  const labelMarginLeft = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 6],
    extrapolate: "clamp",
  });

  const labelOpacity = progress.interpolate({
    inputRange: [0.35, 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  return (
    <Animated.View
      style={[
        styles.tabSlot,
        animatedWidth !== undefined
          ? { width: animatedWidth }
          : { flex: isActive ? 2.1 : 1 },
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: isActive }}
        style={({ pressed }) => [
          styles.tabPressable,
          pressed && !isActive && styles.pressedInactive,
        ]}
      >
        <Icon
          size={17}
          strokeWidth={isActive ? 2.25 : 1.85}
          color={isActive ? activeFg : inactiveFg}
        />

        <Animated.View
          style={[
            styles.labelClip,
            {
              maxWidth: labelMaxWidth,
              marginLeft: labelMarginLeft,
              opacity: labelOpacity,
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[styles.labelText, { color: activeFg }]}
          >
            {label}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  track: {
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
  },
  trackInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  glidingPill: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  tabSlot: {
    height: "100%",
  },
  tabPressable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  pressedInactive: {
    opacity: 0.6,
  },
  labelClip: {
    overflow: "hidden",
  },
  labelText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
});
