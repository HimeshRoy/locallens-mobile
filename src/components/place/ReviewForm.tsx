import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Send, Sparkles, Star, X } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import api from "@/api/axios";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";

const RATING_META = [
  { label: "Tap a star to rate", short: "" },
  { label: "Not great", short: "1.0" },
  { label: "Could be better", short: "2.0" },
  { label: "Pretty good", short: "3.0" },
  { label: "Really enjoyed it", short: "4.0" },
  { label: "Loved it!", short: "5.0" },
];

const QUICK_TAGS = ["Great vibe", "Must visit", "Friendly staff", "Good value"];

interface ReviewFormProps {
  placeId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ReviewForm({
  placeId,
  onSuccess,
  onCancel,
}: ReviewFormProps) {
  const { colors, isDark } = useAppTheme();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [focused, setFocused] = useState(false);

  const starScales = useRef(
    [0, 1, 2, 3, 4].map(() => new Animated.Value(1)),
  ).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const yellowTint = isDark
    ? "rgba(245, 158, 11, 0.16)"
    : "rgba(245, 158, 11, 0.12)";

  const createReview = useMutation({
    mutationFn: async (payload: { rating: number; comment: string }) => {
      const cleanPayload = payload.comment
        ? { rating: payload.rating, comment: payload.comment }
        : { rating: payload.rating };

      try {
        const res = await api.post(`/places/${placeId}/reviews`, cleanPayload);
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status;
        if (status !== 404 && status !== 405) {
          throw err;
        }
      }

      try {
        const res = await api.post("/reviews", {
          placeId,
          ...cleanPayload,
        });
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status;
        if (status !== 404 && status !== 405) {
          throw err;
        }
      }

      const res = await api.post(`/reviews/${placeId}`, cleanPayload);
      return res.data;
    },
    onSuccess: async () => {
      setRating(0);
      setComment("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["place-reviews", placeId] }),
        queryClient.invalidateQueries({ queryKey: ["reviews", placeId] }),
        queryClient.invalidateQueries({ queryKey: ["place"] }),
        queryClient.invalidateQueries({ queryKey: ["my-reviews"] }),
      ]);
      onSuccess?.();
    },
  });

  const handleSelectStar = (value: number) => {
    setRating(value);
    const anim = starScales[value - 1];
    anim.setValue(0.82);
    Animated.spring(anim, {
      toValue: 1,
      stiffness: 420,
      damping: 14,
      useNativeDriver: true,
    }).start();
  };

  const handleTagPress = (tag: string) => {
    setComment((prev) => {
      const trimmed = prev.trim();
      if (trimmed.toLowerCase().includes(tag.toLowerCase())) {
        return prev;
      }
      if (!trimmed) return `${tag}. `;
      const separator = /[.!?]$/.test(trimmed) ? " " : ". ";
      return `${trimmed}${separator}${tag}. `;
    });
  };

  const handleSubmit = () => {
    if (rating < 1 || createReview.isPending) return;

    createReview.mutate({
      rating,
      comment: comment.trim(),
    });
  };

  const canSubmit = rating >= 1 && !createReview.isPending;
  const activeMeta = RATING_META[rating];

  const errorMessage =
    (createReview.error as any)?.response?.data?.message ||
    (createReview.error as any)?.message ||
    "Unable to submit your review. Please try again.";

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Card Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconBadge, { backgroundColor: yellowTint }]}>
            <Star
              size={18}
              strokeWidth={2}
              color={STAR_YELLOW}
              fill={STAR_YELLOW}
            />
          </View>

          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>
              Share your experience
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Help locals know what to expect
            </Text>
          </View>
        </View>

        {onCancel ? (
          <Pressable
            onPress={onCancel}
            hitSlop={10}
            accessibilityLabel="Close review form"
            style={({ pressed }) => [
              styles.closeBtn,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <X size={16} strokeWidth={2.2} color={colors.iconMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Interactive Yellow Star Tray */}
      <View
        style={[
          styles.starTray,
          {
            backgroundColor: colors.background,
            borderColor:
              rating > 0 ? "rgba(245, 158, 11, 0.35)" : colors.border,
          },
        ]}
      >
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((value, idx) => {
            const filled = value <= rating;
            return (
              <Pressable
                key={value}
                onPress={() => handleSelectStar(value)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Rate ${value} out of 5 stars`}
                style={styles.starBtn}
              >
                <Animated.View
                  style={{ transform: [{ scale: starScales[idx] }] }}
                >
                  <Star
                    size={33}
                    strokeWidth={1.7}
                    color={filled ? STAR_YELLOW : colors.iconMuted}
                    fill={filled ? STAR_YELLOW : "transparent"}
                  />
                </Animated.View>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.moodPill,
            {
              backgroundColor: rating > 0 ? yellowTint : colors.surface,
            },
          ]}
        >
          {rating > 0 ? (
            <Text
              allowFontScaling={false}
              style={[styles.moodScore, { color: STAR_YELLOW }]}
            >
              {activeMeta.short}
            </Text>
          ) : null}
          <Text
            allowFontScaling={false}
            style={[
              styles.moodText,
              {
                color: rating > 0 ? STAR_YELLOW : colors.textMuted,
                fontWeight: rating > 0 ? "700" : "500",
              },
            ]}
          >
            {activeMeta.label}
          </Text>
        </View>
      </View>

      {/* Quick Highlight Chips */}
      <View style={styles.tagsWrap}>
        {QUICK_TAGS.map((tag) => {
          const used = comment.toLowerCase().includes(tag.toLowerCase());
          return (
            <Pressable
              key={tag}
              onPress={() => handleTagPress(tag)}
              style={({ pressed }) => [
                styles.tagChip,
                {
                  backgroundColor: used ? yellowTint : colors.background,
                  borderColor: used ? "rgba(245, 158, 11, 0.4)" : colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Sparkles
                size={11}
                strokeWidth={2}
                color={used ? STAR_YELLOW : colors.iconMuted}
              />
              <Text
                style={[
                  styles.tagText,
                  { color: used ? STAR_YELLOW : colors.textSecondary },
                ]}
              >
                {tag}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Comment Input */}
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: colors.background,
            borderColor: focused ? accentBg : colors.border,
          },
        ]}
      >
        <TextInput
          value={comment}
          onChangeText={setComment}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="What stood out? Mention the atmosphere, food, or best time to visit..."
          placeholderTextColor={colors.textMuted}
          multiline
          textAlignVertical="top"
          maxLength={1000}
          editable={!createReview.isPending}
          style={[styles.input, { color: colors.text }]}
        />

        <View style={styles.inputFooter}>
          <Text style={[styles.optionalHint, { color: colors.textMuted }]}>
            Optional · Be honest and helpful
          </Text>
          <Text style={[styles.counter, { color: colors.textMuted }]}>
            {comment.length}/1000
          </Text>
        </View>
      </View>

      {/* Error Banner */}
      {createReview.isError ? (
        <View
          style={[styles.errorBanner, { backgroundColor: colors.dangerSubtle }]}
        >
          <AlertCircle size={15} strokeWidth={2} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.danger }]}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {/* Submit Action */}
      <Pressable
        onPress={handleSubmit}
        disabled={!canSubmit}
        style={({ pressed }) => [
          styles.submitBtn,
          {
            backgroundColor: accentBg,
            opacity: !canSubmit ? 0.38 : pressed ? 0.85 : 1,
          },
        ]}
      >
        {createReview.isPending ? (
          <View style={styles.btnContent}>
            <ActivityIndicator size="small" color={accentFg} />
            <Text style={[styles.submitText, { color: accentFg }]}>
              Posting...
            </Text>
          </View>
        ) : (
          <View style={styles.btnContent}>
            <Send size={15} strokeWidth={2.2} color={accentFg} />
            <Text style={[styles.submitText, { color: accentFg }]}>
              Post Review
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.25,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  starTray: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 10,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  starBtn: {
    padding: 2,
  },
  moodPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  moodScore: {
    fontSize: 12,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  moodText: {
    fontSize: 12,
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  inputBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
  },
  input: {
    minHeight: 84,
    fontSize: 14,
    lineHeight: 20,
    padding: 0,
  },
  inputFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionalHint: {
    fontSize: 11,
  },
  counter: {
    fontSize: 11,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "500",
    lineHeight: 17,
  },
  submitBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  submitText: {
    fontSize: 14.5,
    fontWeight: "700",
  },
});
