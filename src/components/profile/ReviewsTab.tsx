import { Star } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { useMyReviews } from "../../hooks/useMyReviews";

export default function ReviewsTab() {
  const router = useRouter();

  const { data, isLoading } = useMyReviews(true);

  const reviews = data?.data ?? [];

  const handleReviewPress = (slug?: string) => {
    if (!slug) {
      return;
    }

    router.push({
      pathname: "/places/[slug]",
      params: {
        slug,
        scrollTo: "reviews",
      },
    } as any);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" />

        <Text style={styles.loadingText}>
          Loading reviews...
        </Text>
      </View>
    );
  }

  if (!reviews.length) {
    return (
      <View style={styles.empty}>
        <Star
          size={28}
          strokeWidth={1.5}
          color="#a1a1aa"
        />

        <Text style={styles.emptyTitle}>
          No reviews yet
        </Text>

        <Text style={styles.emptyText}>
          Your reviews will appear here.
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
            pressed && styles.reviewPressed,
          ]}
          onPress={() =>
            handleReviewPress(review.place?.slug)
          }
        >
          <Image
            source={{
              uri:
                review.place?.coverImage ||
                "https://placehold.co/100x100/e4e4e7/71717a?text=P",
            }}
            style={styles.placeImage}
          />

          <View style={styles.reviewContent}>
            <View style={styles.topRow}>
              <View style={styles.placeInfo}>
                <Text
                  style={styles.placeName}
                  numberOfLines={1}
                >
                  {review.place?.name}
                </Text>

                {review.place?.city ? (
                  <Text
                    style={styles.city}
                    numberOfLines={1}
                  >
                    {review.place.city}
                  </Text>
                ) : null}
              </View>

              <View style={styles.rating}>
                <Star
                  size={13}
                  strokeWidth={1.8}
                  color="#f59e0b"
                  fill="#f59e0b"
                />

                <Text style={styles.ratingText}>
                  {review.rating}
                </Text>
              </View>
            </View>

            {review.comment ? (
              <Text style={styles.comment}>
                {review.comment}
              </Text>
            ) : null}

            {review.createdAt ? (
              <Text style={styles.date}>
                {new Date(
                  review.createdAt,
                ).toLocaleDateString("en-IN", {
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
    paddingTop: 4,
    paddingBottom: 120,
  },

  review: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f2",
  },

  reviewPressed: {
    opacity: 0.65,
  },

  placeImage: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#f4f4f5",
  },

  reviewContent: {
    flex: 1,
    marginLeft: 12,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  placeInfo: {
    flex: 1,
    marginRight: 10,
  },

  placeName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  city: {
    marginTop: 2,
    fontSize: 11,
    color: "#71717a",
  },

  rating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },

  ratingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#18181b",
  },

  comment: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    color: "#27272a",
  },

  date: {
    marginTop: 7,
    fontSize: 10,
    color: "#a1a1aa",
  },

  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },

  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: "#71717a",
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingVertical: 60,
  },

  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "600",
    color: "#18181b",
  },

  emptyText: {
    marginTop: 5,
    fontSize: 13,
    color: "#71717a",
  },
});