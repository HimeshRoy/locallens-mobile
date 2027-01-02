import { useRouter } from "expo-router";
import { MapPin, Star } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";
import { useMyReviews } from "../../hooks/useMyReviews";

export default function ReviewsTab() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const { data, isLoading } = useMyReviews(true);
  const reviews = data?.data ?? [];

  const handleReviewPress = (slug?: string) => {
    if (!slug) return;

    router.push({
      pathname: "/places/[slug]",
      params: { slug, scrollTo: "reviews" },
    } as any);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={colors.textMuted} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading reviews...
        </Text>
      </View>
    );
  }

  if (!reviews.length) {
    return (
      <View style={styles.empty}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Star size={24} strokeWidth={1.6} color={colors.iconMuted} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No reviews yet
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Reviews you write for places will appear here.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {reviews.map((review: any) => (
        <Pressable
          key={review.id}
          style={({ pressed }) => [
            styles.review,
            { borderBottomColor: colors.border },
            pressed && { backgroundColor: colors.surface },
          ]}
          onPress={() => handleReviewPress(review.place?.slug)}
        >
          {review.place?.coverImage ? (
            <Image
              source={{ uri: review.place.coverImage }}
              style={[
                styles.placeImage,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            />
          ) : (
            <View
              style={[
                styles.placeImageFallback,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <MapPin size={18} strokeWidth={1.8} color={colors.iconMuted} />
            </View>
          )}

          <View style={styles.reviewContent}>
            <View style={styles.topRow}>
              <View style={styles.placeInfo}>
                <Text
                  style={[styles.placeName, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {review.place?.name}
                </Text>

                {review.place?.city ? (
                  <Text
                    style={[styles.city, { color: colors.textMuted }]}
                    numberOfLines={1}
                  >
                    {review.place.city}
                  </Text>
                ) : null}
              </View>

              <View
                style={[
                  styles.ratingPill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Star
                  size={11}
                  strokeWidth={2}
                  color={colors.text}
                  fill={colors.text}
                />
                <Text style={[styles.ratingText, { color: colors.text }]}>
                  {review.rating}
                </Text>
              </View>
            </View>

            {review.comment ? (
              <Text style={[styles.comment, { color: colors.textSecondary }]}>
                {review.comment}
              </Text>
            ) : null}

            {review.createdAt ? (
              <Text style={[styles.date, { color: colors.textMuted }]}>
                {new Date(review.createdAt).toLocaleDateString("en-IN", {
                  month: "short",
                  year: "numeric",
                })}
              </Text>
            ) : null}
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 32,
  },
  review: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  placeImage: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  placeImageFallback: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  placeInfo: {
    flex: 1,
  },
  placeName: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  city: {
    marginTop: 2,
    fontSize: 12,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: "700",
  },
  comment: {
    marginTop: 7,
    fontSize: 13.5,
    lineHeight: 19,
  },
  date: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: "500",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 44,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 56,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: "700",
  },
  emptyText: {
    marginTop: 5,
    fontSize: 13,
    textAlign: "center",
  },
});
