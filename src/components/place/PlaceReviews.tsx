import {
  MoreVertical,
  Pencil,
  Star,
  Trash2,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRef, useState } from "react";

import { usePlaceReviews } from "../../hooks/usePlaceReviews";
import { useDeleteReview } from "../../hooks/useDeleteReview";
import { useAuthStore } from "../../store/auth.store";
import type { Review } from "../../api/reviews.api";
import EditReviewForm from "./EditReviewForm";

interface PlaceReviewsProps {
  placeId: string;
}

interface MenuPosition {
  x: number;
  y: number;
  width: number;
  height: number;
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

  const {
    data,
    isLoading,
    isError,
  } = usePlaceReviews(placeId);

  const deleteReview = useDeleteReview();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editingReview, setEditingReview] =
    useState<Review | null>(null);

  const [menuPosition, setMenuPosition] =
    useState<MenuPosition | null>(null);

  const menuButtonRefs = useRef<
    Record<string, View | null>
  >({});

  const response = data?.data;

  const reviews: Review[] =
    response?.reviews ?? [];

  const averageRating = Number(
    response?.averageRating ?? 0,
  );

  const totalReviews =
    response?.totalReviews ?? 0;

  const closeMenu = () => {
    setOpenMenu(null);
    setMenuPosition(null);
  };

  const openReviewMenu = (reviewId: string) => {
    const button =
      menuButtonRefs.current[reviewId];

    if (!button) {
      return;
    }

    button.measureInWindow(
      (x, y, width, height) => {
        setMenuPosition({
          x,
          y,
          width,
          height,
        });

        setOpenMenu(reviewId);
      },
    );
  };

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
            closeMenu();
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator
          size="small"
          color="#2563eb"
        />

        <Text style={styles.stateText}>
          Loading reviews...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateText}>
          Unable to load reviews.
        </Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <View style={styles.summary}>
          <View style={styles.summaryRating}>
            <Text style={styles.averageRating}>
              {averageRating.toFixed(1)}
            </Text>

            <View>
              <View style={styles.summaryStars}>
                {Array.from({
                  length: 5,
                }).map((_, index) => (
                  <Star
                    key={index}
                    size={15}
                    strokeWidth={1.7}
                    color={
                      index <
                      Math.round(
                        averageRating,
                      )
                        ? "#f59e0b"
                        : "#d4d4d8"
                    }
                    fill={
                      index <
                      Math.round(
                        averageRating,
                      )
                        ? "#f59e0b"
                        : "transparent"
                    }
                  />
                ))}
              </View>

              <Text style={styles.totalReviews}>
                {totalReviews}{" "}
                {totalReviews === 1
                  ? "review"
                  : "reviews"}
              </Text>
            </View>
          </View>
        </View>

        {reviews.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Star
              size={28}
              color="#a1a1aa"
              strokeWidth={1.5}
            />

            <Text style={styles.emptyTitle}>
              No reviews yet
            </Text>

            <Text style={styles.emptyText}>
              Be the first to review this place.
            </Text>
          </View>
        ) : (
          <View style={styles.reviewList}>
            {editingReview && (
              <EditReviewForm
                review={editingReview}
                onCancel={() =>
                  setEditingReview(null)
                }
                onSuccess={() =>
                  setEditingReview(null)
                }
              />
            )}

            {reviews.map((review) => {
              const isOwner =
                user?.id === review.user.id;

              return (
                <View
                  key={review.id}
                  style={styles.reviewCard}
                >
                  <View style={styles.reviewHeader}>
                    <View style={styles.userInfo}>
                      <View style={styles.avatar}>
                        {review.user.avatar ? (
                          <Image
                            source={{
                              uri: review.user.avatar,
                            }}
                            style={
                              styles.avatarImage
                            }
                          />
                        ) : (
                          <Text
                            style={
                              styles.avatarText
                            }
                          >
                            {review.user.fullName
                              ?.charAt(0)
                              .toUpperCase()}
                          </Text>
                        )}
                      </View>

                      <View
                        style={styles.userDetails}
                      >
                        <Text
                          style={
                            styles.fullName
                          }
                          numberOfLines={1}
                        >
                          {review.user.fullName}
                        </Text>

                        <Text
                          style={
                            styles.username
                          }
                        >
                          @{review.user.username}
                        </Text>
                      </View>
                    </View>

                    {isOwner && (
                      <View>
                        <View
                          ref={(ref) => {
                            menuButtonRefs.current[
                              review.id
                            ] = ref;
                          }}
                        >
                          <Pressable
                            onPress={() => {
                              if (
                                openMenu ===
                                review.id
                              ) {
                                closeMenu();
                              } else {
                                openReviewMenu(
                                  review.id,
                                );
                              }
                            }}
                            style={
                              styles.menuButton
                            }
                          >
                            <MoreVertical
                              size={19}
                              color="#71717a"
                              strokeWidth={1.8}
                            />
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </View>

                  <View style={styles.ratingRow}>
                    {Array.from({
                      length: 5,
                    }).map((_, index) => {
                      const filled =
                        index < review.rating;

                      return (
                        <Star
                          key={index}
                          size={15}
                          color={
                            filled
                              ? "#f59e0b"
                              : "#d4d4d8"
                          }
                          fill={
                            filled
                              ? "#f59e0b"
                              : "transparent"
                          }
                          strokeWidth={1.7}
                        />
                      );
                    })}
                  </View>

                  {review.comment ? (
                    <Text
                      style={styles.comment}
                    >
                      {review.comment}
                    </Text>
                  ) : null}

                  <Text style={styles.date}>
                    {formatDate(
                      review.createdAt,
                    )}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <Modal
        visible={openMenu !== null}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeMenu}
          />

          {menuPosition && openMenu && (
            <View
              style={[
                styles.menu,
                {
                  top:
                    menuPosition.y +
                    menuPosition.height +
                    4,
                  left:
                    menuPosition.x +
                    menuPosition.width -
                    130,
                },
              ]}
            >
              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  const review =
                    reviews.find(
                      (item) =>
                        item.id ===
                        openMenu,
                    );

                  if (review) {
                    setEditingReview(
                      review,
                    );
                  }

                  closeMenu();
                }}
              >
                <Pencil
                  size={16}
                  color="#18181b"
                />

                <Text
                  style={styles.menuText}
                >
                  Edit
                </Text>
              </Pressable>

              <Pressable
                style={styles.menuItem}
                onPress={() =>
                  handleDelete(openMenu)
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
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },

  summary: {
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderRadius: 16,
    backgroundColor: "#fafafa",
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },

  summaryRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  averageRating: {
    fontSize: 28,
    fontWeight: "700",
    color: "#18181b",
  },

  summaryStars: {
    flexDirection: "row",
    gap: 2,
  },

  totalReviews: {
    marginTop: 3,
    fontSize: 12,
    color: "#71717a",
  },

  reviewList: {
    marginTop: 14,
    gap: 12,
  },

  reviewCard: {
    padding: 15,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },

  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  userInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#e4e4e7",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
  },

  avatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#52525b",
  },

  userDetails: {
    flex: 1,
    marginLeft: 10,
  },

  fullName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  username: {
    marginTop: 2,
    fontSize: 12,
    color: "#71717a",
  },

  menuButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },

  ratingRow: {
    flexDirection: "row",
    gap: 3,
    marginTop: 12,
  },

  comment: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    color: "#3f3f46",
  },

  date: {
    marginTop: 10,
    fontSize: 11,
    color: "#a1a1aa",
  },

  emptyContainer: {
    minHeight: 150,
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#fafafa",
  },

  emptyTitle: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: "700",
    color: "#18181b",
  },

  emptyText: {
    marginTop: 4,
    fontSize: 13,
    textAlign: "center",
    color: "#71717a",
  },

  stateContainer: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  stateText: {
    fontSize: 13,
    color: "#71717a",
  },

  modalContainer: {
    flex: 1,
  },

  modalBackdrop: {
  ...StyleSheet.absoluteFill,
},
  menu: {
    position: "absolute",
    width: 130,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  menuText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#18181b",
  },

  deleteText: {
    color: "#dc2626",
  },
});