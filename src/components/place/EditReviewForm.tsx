import { AlertCircle, Check, Pencil, Star } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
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

import type { Review } from "@/api/reviews.api";
import { useAppTheme } from "@/hooks/use-theme";
import { useUpdateReview } from "@/hooks/useUpdateReview";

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

interface EditReviewFormProps {
  review: Review;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function EditReviewForm({
  review,
  onCancel,
  onSuccess,
}: EditReviewFormProps) {
  const { colors, isDark } = useAppTheme();
  const updateReview = useUpdateReview();

  const [rating, setRating] = useState(review.rating);
  const [comment, setComment] = useState(review.comment ?? "");
  const [focused, setFocused] = useState(false);

  const starScales = useRef(
    [0, 1, 2, 3, 4].map(() => new Animated.Value(1)),
  ).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const yellowTint = isDark
    ? "rgba(245, 158, 11, 0.16)"
    : "rgba(245, 158, 11, 0.12)";

  useEffect(() => {
    setRating(review.rating);
    setComment(review.comment ?? "");
  }, [review]);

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

  const handleUpdate = () => {
    if (rating < 1 || updateReview.isPending) return;

    updateReview.mutate(
      {
        reviewId: review.id,
        payload: {
          rating,
          comment: comment.trim(),
        },
      },
      {
        onSuccess: () => onSuccess(),
      },
    );
  };

  const activeMeta = RATING_META[Math.min(5, Math.max(0, rating))];
  const canSave = rating >= 1 && !updateReview.isPending;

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
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.iconBadge, { backgroundColor: yellowTint }]}>
          <Pencil size={16} strokeWidth={2.1} color={STAR_YELLOW} />
        </View>

        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>
            Edit your review
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Update your rating or experience
          </Text>
        </View>
      </View>

      {/* Interactive Yellow Star Tray */}
      <View
        style={[
          styles.starTray,
          {
            backgroundColor: colors.background,
            borderColor: "rgba(245, 158, 11, 0.35)",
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

        <View style={[styles.moodPill, { backgroundColor: yellowTint }]}>
          <Text
            allowFontScaling={false}
            style={[styles.moodScore, { color: STAR_YELLOW }]}
          >
            {activeMeta.short}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.moodText, { color: STAR_YELLOW }]}
          >
            {activeMeta.label}
          </Text>
        </View>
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
          placeholder="Update your thoughts about this place..."
          placeholderTextColor={colors.textMuted}
          multiline
          textAlignVertical="top"
          maxLength={1000}
          editable={!updateReview.isPending}
          style={[styles.input, { color: colors.text }]}
        />

        <View style={styles.inputFooter}>
          <Text style={[styles.optionalHint, { color: colors.textMuted }]}>
            Changes appear immediately
          </Text>
          <Text style={[styles.counter, { color: colors.textMuted }]}>
            {comment.length}/1000
          </Text>
        </View>
      </View>

      {updateReview.isError ? (
        <View
          style={[styles.errorBanner, { backgroundColor: colors.dangerSubtle }]}
        >
          <AlertCircle size={15} strokeWidth={2} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.danger }]}>
            Unable to update your review. Please try again.
          </Text>
        </View>
      ) : null}

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          onPress={onCancel}
          disabled={updateReview.isPending}
          style={({ pressed }) => [
            styles.cancelBtn,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Text style={[styles.cancelText, { color: colors.text }]}>
            Cancel
          </Text>
        </Pressable>

        <Pressable
          onPress={handleUpdate}
          disabled={!canSave}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: accentBg,
              opacity: !canSave ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
        >
          {updateReview.isPending ? (
            <ActivityIndicator size="small" color={accentFg} />
          ) : (
            <View style={styles.btnContent}>
              <Check size={16} strokeWidth={2.4} color={accentFg} />
              <Text style={[styles.saveText, { color: accentFg }]}>
                Save Changes
              </Text>
            </View>
          )}
        </Pressable>
      </View>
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
    fontWeight: "700",
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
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
    minHeight: 88,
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
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
  },
  saveBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  saveText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
