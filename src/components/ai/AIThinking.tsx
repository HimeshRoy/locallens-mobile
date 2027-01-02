import { Sparkles } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

const STATUS_LINES = [
  "Searching local spots...",
  "Checking ratings & reviews...",
  "Curating recommendations...",
];

export default function AIThinking() {
  const { colors, isDark } = useAppTheme();
  const [statusIdx, setStatusIdx] = useState(0);

  const dots = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  const accentColor = isDark ? "#FFFFFF" : BRAND_BLUE;

  useEffect(() => {
    const animations = dots.map((dot, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(idx * 140),
          Animated.timing(dot, {
            toValue: 1,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 320,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(240),
        ]),
      ),
    );

    animations.forEach((anim) => anim.start());

    const labelTimer = setInterval(() => {
      setStatusIdx((prev) => (prev + 1) % STATUS_LINES.length);
    }, 2200);

    return () => {
      animations.forEach((anim) => anim.stop());
      clearInterval(labelTimer);
    };
  }, [dots]);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Sparkles size={13} strokeWidth={2.2} color={accentColor} />
        </View>
        <Text style={[styles.label, { color: colors.textMuted }]}>
          LocalLens AI
        </Text>
      </View>

      <View
        style={[
          styles.bubble,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.dotsRow}>
          {dots.map((dot, idx) => {
            const translateY = dot.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -4],
            });
            const opacity = dot.interpolate({
              inputRange: [0, 1],
              outputRange: [0.35, 1],
            });

            return (
              <Animated.View
                key={idx}
                style={[
                  styles.dot,
                  {
                    backgroundColor: accentColor,
                    opacity,
                    transform: [{ translateY }],
                  },
                ]}
              />
            );
          })}
        </View>

        <Text style={[styles.statusText, { color: colors.textMuted }]}>
          {STATUS_LINES[statusIdx]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: "flex-start",
    marginBottom: 18,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 7,
    marginLeft: 2,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  bubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 14,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
