import { RefreshCw, Sparkles } from "lucide-react-native";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";
import AIRecommendedPlaces from "./AIRecommendedPlaces";

const BRAND_BLUE = "#1D4ED8";

interface AIMessageProps {
  role: "user" | "assistant";
  content: string;
  places?: any[];
  isError?: boolean;
  onRetry?: () => void;
}

function FormattedLine({
  text,
  textColor,
  boldColor,
}: {
  text: string;
  textColor: string;
  boldColor: string;
}) {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);

  return (
    <Text style={[styles.assistantText, { color: textColor }]}>
      {segments.map((segment, index) => {
        if (segment.startsWith("**") && segment.endsWith("**")) {
          return (
            <Text key={index} style={[styles.boldText, { color: boldColor }]}>
              {segment.slice(2, -2)}
            </Text>
          );
        }
        return <Text key={index}>{segment}</Text>;
      })}
    </Text>
  );
}

export default function AIMessage({
  role,
  content,
  places,
  isError = false,
  onRetry,
}: AIMessageProps) {
  const { colors, isDark } = useAppTheme();
  const isUser = role === "user";

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  if (isUser) {
    return (
      <Animated.View
        style={[styles.userRow, { opacity, transform: [{ translateY }] }]}
      >
        <View style={[styles.userBubble, { backgroundColor: accentBg }]}>
          <Text selectable style={[styles.userText, { color: accentFg }]}>
            {content}
          </Text>
        </View>
      </Animated.View>
    );
  }

  const lines = content.split("\n");

  return (
    <Animated.View
      style={[styles.assistantWrap, { opacity, transform: [{ translateY }] }]}
    >
      <View style={styles.assistantHeader}>
        <View
          style={[
            styles.aiAvatar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Sparkles size={13} strokeWidth={2.2} color={accentBg} />
        </View>
        <Text style={[styles.aiLabel, { color: colors.textMuted }]}>
          LocalLens AI
        </Text>
      </View>

      <View
        style={[
          styles.assistantCard,
          {
            backgroundColor: isError ? colors.dangerSubtle : colors.surface,
            borderColor: isError
              ? isDark
                ? "rgba(239, 68, 68, 0.3)"
                : "#FECACA"
              : colors.border,
          },
        ]}
      >
        <View style={styles.formattedBody}>
          {lines.map((rawLine, idx) => {
            const trimmed = rawLine.trim();
            if (!trimmed) {
              return <View key={idx} style={styles.paragraphGap} />;
            }

            const bulletMatch = trimmed.match(/^[-•*]\s+(.*)$/);
            if (bulletMatch) {
              return (
                <View key={idx} style={styles.bulletRow}>
                  <View
                    style={[styles.bulletDot, { backgroundColor: accentBg }]}
                  />
                  <View style={styles.bulletContent}>
                    <FormattedLine
                      text={bulletMatch[1]}
                      textColor={isError ? colors.danger : colors.textSecondary}
                      boldColor={isError ? colors.danger : colors.text}
                    />
                  </View>
                </View>
              );
            }

            return (
              <FormattedLine
                key={idx}
                text={trimmed}
                textColor={isError ? colors.danger : colors.textSecondary}
                boldColor={isError ? colors.danger : colors.text}
              />
            );
          })}
        </View>

        {isError && onRetry ? (
          <Pressable
            onPress={onRetry}
            style={({ pressed }) => [
              styles.retryBtn,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <RefreshCw size={13} strokeWidth={2.2} color={colors.text} />
            <Text style={[styles.retryText, { color: colors.text }]}>
              Try again
            </Text>
          </Pressable>
        ) : null}
      </View>

      {places && places.length > 0 ? (
        <View style={styles.placesWrap}>
          <AIRecommendedPlaces places={places} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    width: "100%",
    alignItems: "flex-end",
    marginBottom: 16,
  },
  userBubble: {
    maxWidth: "84%",
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 20,
    borderBottomRightRadius: 6,
  },
  userText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500",
  },
  assistantWrap: {
    width: "100%",
    marginBottom: 18,
  },
  assistantHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 7,
    marginLeft: 2,
  },
  aiAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  aiLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  assistantCard: {
    borderRadius: 20,
    borderTopLeftRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  formattedBody: {
    gap: 5,
  },
  paragraphGap: {
    height: 5,
  },
  assistantText: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  boldText: {
    fontWeight: "700",
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    paddingLeft: 2,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 9,
  },
  bulletContent: {
    flex: 1,
  },
  retryBtn: {
    alignSelf: "flex-start",
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  retryText: {
    fontSize: 12,
    fontWeight: "700",
  },
  placesWrap: {
    marginTop: 10,
  },
});
