import {
  MoreVertical,
  Pencil,
  Star,
  Trash2,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useState } from "react";

import { usePlaceReviews } from "../../hooks/usePlaceReviews";
import { useDeleteReview } from "../../hooks/useDeleteReview";
import { useAuthStore } from "../../store/auth.store";
import type { Review } from "../../api/reviews.api";
import ReviewForm from "./ReviewForm";

interface PlaceReviewsProps {
  placeId: string;
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function PlaceReviews({
  placeId,
}: PlaceReviewsProps) {
  const { user } = useAuthStore();
  const { data, isLoading, isError } = usePlaceReviews(placeId);
  const deleteReview = useDeleteReview();

  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const response = data?.data;

  const reviews: Review[] = response?.reviews ?? [];
  const averageRating = Number(response?.averageRating ?? 0);
  const totalReviews = response?.totalReviews ?? 0;

  const myReview = reviews.find(
    (review) => review.user.id === user?.id
  );

  const handleDelete = (reviewId: string) => {
    Alert.alert(
      "Delete Review",
      "Are you sure you want to delete this review?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteReview.mutate(reviewId);
            setOpenMenu(null);
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Unable to load reviews.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <View style={styles.summary}>
        <View style={styles.ratingBox}>
          <Text style={styles.averageRating}>
            {averageRating.toFixed(1)}
          </Text>

          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={16}
                color="#f59e0b"
                fill={
                  star <= Math.round(averageRating)
                    ? "#f59e0b"
                    : "transparent"
                }
              />
            ))}
          </View>
        </View>

        <Text style={styles.totalReviews}>
          {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
        </Text>
      </View>

      {!myReview && (
        <ReviewForm placeId={placeId} />
      )}

      {reviews.length === 0 ? (
        <View style={styles.empty}>
          <Star size={30} color="#a1a1aa" />
          <Text style={styles.emptyTitle}>
            No reviews yet
          </Text>
          <Text style={styles.emptyText}>
            Be the first to review this place.
          </Text>
        </View>
      ) : (
        <View style={styles.reviewList}>
          {reviews.map((review) => {
            const isOwner = user?.id === review.user.id;

            return (
              <View
                key={review.id}
                style={styles.reviewCard}
              >
                <View style={styles.reviewHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {review.user.fullName
                        ?.charAt(0)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.userInfo}>
                    <Text style={styles.fullName}>
                      {review.user.fullName}
                    </Text>

                    <Text style={styles.username}>
                      @{review.user.username}
                    </Text>
                  </View>

                  {isOwner && (
                    <View>
                      <Pressable
                        onPress={() =>
                          setOpenMenu(
                            openMenu === review.id
                              ? null
                              : review.id
                          )
                        }
                        style={styles.menuButton}
                      >
                        <MoreVertical
                          size={20}
                          color="#71717a"
                        />
                      </Pressable>

                      {openMenu === review.id && (
                        <View style={styles.menu}>
                          <Pressable
                            style={styles.menuItem}
                            onPress={() => {
                              setOpenMenu(null);
                            }}
                          >
                            <Pencil
                              size={16}
                              color="#18181b"
                            />

                            <Text style={styles.menuText}>
                              Edit
                            </Text>
                          </Pressable>

                          <Pressable
                            style={styles.menuItem}
                            onPress={() =>
                              handleDelete(review.id)
                            }
                          >
                            <Trash2
                              size={16}
                              color="#dc2626"
                            />

                            <Text
                              style={[
                                styles.menuText,
                                styles.deleteText,
                              ]}
                            >
                              Delete
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  )}
                </View>

                <View style={styles.ratingRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={15}
                      color="#f59e0b"
                      fill={
                        star <= review.rating
                          ? "#f59e0b"
                          : "transparent"
                      }
                    />
                  ))}
                </View>

                {review.comment ? (
                  <Text style={styles.comment}>
                    {review.comment}
                  </Text>
                ) : null}

                <Text style={styles.date}>
                  {formatDate(review.createdAt)}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },

  center: {
    paddingVertical: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  summary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },

  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  averageRating: {
    fontSize: 24,
    fontWeight: "700",
    color: "#18181b",
  },

  stars: {
    flexDirection: "row",
    gap: 2,
  },

  totalReviews: {
    fontSize: 14,
    color: "#71717a",
  },

  reviewList: {
    gap: 12,
  },

  reviewCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    padding: 16,
  },

  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e4e4e7",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#52525b",
  },

  userInfo: {
    flex: 1,
    marginLeft: 10,
  },

  fullName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#18181b",
  },

  username: {
    fontSize: 13,
    color: "#71717a",
    marginTop: 2,
  },

  menuButton: {
    padding: 4,
  },

  menu: {
    position: "absolute",
    right: 0,
    top: 34,
    width: 130,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingVertical: 6,
    zIndex: 20,
    elevation: 5,
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  menuText: {
    fontSize: 14,
    color: "#18181b",
  },

  deleteText: {
    color: "#dc2626",
  },

  ratingRow: {
    flexDirection: "row",
    gap: 2,
    marginTop: 12,
  },

  comment: {
    fontSize: 14,
    lineHeight: 21,
    color: "#3f3f46",
    marginTop: 10,
  },

  date: {
    fontSize: 12,
    color: "#a1a1aa",
    marginTop: 10,
  },

  empty: {
    alignItems: "center",
    paddingVertical: 30,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#18181b",
    marginTop: 10,
  },

  emptyText: {
    fontSize: 13,
    color: "#71717a",
    marginTop: 4,
  },

  errorText: {
    fontSize: 14,
    color: "#dc2626",
  },
});