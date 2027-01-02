import { useRouter } from "expo-router";
import {
  MessageSquarePlus,
  MoreVertical,
  Pencil,
  Star,
  Trash2,
} from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import type { Review } from "@/api/reviews.api";
import { useAppTheme } from "@/hooks/use-theme";
import { useDeleteReview } from "@/hooks/useDeleteReview";
import { usePlaceReviews } from "@/hooks/usePlaceReviews";
import { useAuthStore } from "@/store/auth.store";
import EditReviewForm from "./EditReviewForm";
import ReviewForm from "./ReviewForm";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";
const MENU_WIDTH = 144;

interface PlaceReviewsProps {
  placeId: string;
}

interface MenuPosition {
  x: number;
  y: number;
}

const formatDate = (date?: string) => {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (fullName?: string, username?: string) => {
  const source = (fullName || username || "").trim();
  if (!source) return "U";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

export default function PlaceReviews({ placeId }: PlaceReviewsProps) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();

  const { user } = useAuthStore();
  const { data, isLoading, isError } = usePlaceReviews(placeId);
  const deleteReview = useDeleteReview();

  const [showWriteForm, setShowWriteForm] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);

  const menuButtonRefs = useRef<Record<string, View | null>>({});

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const yellowTint = isDark
    ? "rgba(245, 158, 11, 0.16)"
    : "rgba(245, 158, 11, 0.12)";

  const response = data?.data;
  const reviews: Review[] = Array.isArray(response?.reviews)
    ? response.reviews
    : [];

  const parsedAvg = Number(response?.averageRating ?? 0);
  const averageRating = Number.isFinite(parsedAvg) ? parsedAvg : 0;
  const totalReviews = Number(response?.totalReviews ?? reviews.length) || 0;

  const myReview = useMemo(
    () =>
      user?.id
        ? reviews.find((review) => review?.user?.id === user.id)
        : undefined,
    [reviews, user?.id],
  );

  const distribution = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    reviews.forEach((rev) => {
      const idx = Math.min(5, Math.max(1, Math.round(rev.rating ?? 0))) - 1;
      counts[idx] += 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star - 1],
      percent:
        reviews.length > 0
          ? Math.round((counts[star - 1] / reviews.length) * 100)
          : 0,
    }));
  }, [reviews]);

  const closeMenu = () => {
    setOpenMenuId(null);
    setMenuPosition(null);
  };

  const openReviewMenu = (reviewId: string) => {
    const button = menuButtonRefs.current[reviewId];
    if (!button) return;

    button.measureInWindow((x, y, width, height) => {
      let left = x + width - MENU_WIDTH;
      if (left < 12) left = 12;
      if (left + MENU_WIDTH > screenWidth - 12) {
        left = screenWidth - MENU_WIDTH - 12;
      }

      setMenuPosition({ x: left, y: y + height + 6 });
      setOpenMenuId(reviewId);
    });
  };

  const handleDelete = (reviewId: string) => {
    closeMenu();
    Alert.alert(
      "Delete Review",
      "Are you sure you want to delete your review?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteReview.mutate(reviewId),
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <View style={styles.stateBox}>
        <ActivityIndicator size="small" color={accentBg} />
        <Text style={[styles.stateText, { color: colors.textMuted }]}>
          Loading reviews...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.stateBox}>
        <Text style={[styles.stateText, { color: colors.textMuted }]}>
          Unable to load reviews right now.
        </Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        {/* Rating Breakdown Summary */}
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.summaryLeft}>
            <Text style={[styles.avgScore, { color: colors.text }]}>
              {averageRating > 0 ? averageRating.toFixed(1) : "0.0"}
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= Math.round(averageRating);
                return (
                  <Star
                    key={star}
                    size={14}
                    strokeWidth={1.8}
                    color={filled ? STAR_YELLOW : colors.iconMuted}
                    fill={filled ? STAR_YELLOW : "transparent"}
                  />
                );
              })}
            </View>
            <Text style={[styles.totalText, { color: colors.textMuted }]}>
              {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
            </Text>
          </View>

          <View
            style={[styles.summaryDivider, { backgroundColor: colors.border }]}
          />

          <View style={styles.barsWrap}>
            {distribution.map((row) => (
              <View key={row.star} style={styles.barRow}>
                <Text style={[styles.barStar, { color: colors.textMuted }]}>
                  {row.star}
                </Text>
                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${row.percent}%`,
                        backgroundColor: STAR_YELLOW,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Write Review Trigger / Form */}
        {!myReview ? (
          showWriteForm ? (
            <ReviewForm
              placeId={placeId}
              onSuccess={() => setShowWriteForm(false)}
              onCancel={() => setShowWriteForm(false)}
            />
          ) : (
            <Pressable
              onPress={() => setShowWriteForm(true)}
              style={({ pressed }) => [
                styles.writeTrigger,
                {
                  backgroundColor: accentBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <MessageSquarePlus size={17} strokeWidth={2.1} color={accentFg} />
              <Text style={[styles.writeTriggerText, { color: accentFg }]}>
                Write a Review
              </Text>
            </Pressable>
          )
        ) : null}

        {/* Inline Edit Review Form */}
        {editingReview ? (
          <EditReviewForm
            review={editingReview}
            onCancel={() => setEditingReview(null)}
            onSuccess={() => setEditingReview(null)}
          />
        ) : null}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[styles.emptyIconCircle, { backgroundColor: yellowTint }]}
            >
              <Star
                size={22}
                strokeWidth={1.8}
                color={STAR_YELLOW}
                fill={STAR_YELLOW}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No reviews yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              Be the first to share your thoughts about this place.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {reviews.map((review) => {
              const isOwner = Boolean(user?.id && review?.user?.id === user.id);

              return (
                <View
                  key={review.id}
                  style={[
                    styles.reviewCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.reviewHeader}>
                    <Pressable
                      onPress={() => {
                        if (review.user?.username) {
                          router.push(`/users/${review.user.username}` as any);
                        }
                      }}
                      style={styles.authorRow}
                    >
                      {review.user?.avatar ? (
                        <Image
                          source={{ uri: review.user.avatar }}
                          style={[
                            styles.avatar,
                            {
                              backgroundColor: colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        />
                      ) : (
                        <View
                          style={[
                            styles.avatarFallback,
                            {
                              backgroundColor: colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.avatarInitials,
                              { color: colors.text },
                            ]}
                          >
                            {getInitials(
                              review.user?.fullName,
                              review.user?.username,
                            )}
                          </Text>
                        </View>
                      )}

                      <View style={styles.authorInfo}>
                        <Text
                          numberOfLines={1}
                          style={[styles.fullName, { color: colors.text }]}
                        >
                          {review.user?.fullName || "LocalLens User"}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.metaRow, { color: colors.textMuted }]}
                        >
                          {review.user?.username
                            ? `@${review.user.username} · `
                            : ""}
                          {formatDate(review.createdAt)}
                        </Text>
                      </View>
                    </Pressable>

                    <View style={styles.headerRight}>
                      <View
                        style={[
                          styles.scoreChip,
                          { backgroundColor: yellowTint },
                        ]}
                      >
                        <Star
                          size={11}
                          strokeWidth={2}
                          color={STAR_YELLOW}
                          fill={STAR_YELLOW}
                        />
                        <Text
                          style={[styles.scoreChipText, { color: STAR_YELLOW }]}
                        >
                          {review.rating}
                        </Text>
                      </View>

                      {isOwner ? (
                        <View
                          ref={(ref) => {
                            menuButtonRefs.current[review.id] = ref;
                          }}
                        >
                          <Pressable
                            onPress={() =>
                              openMenuId === review.id
                                ? closeMenu()
                                : openReviewMenu(review.id)
                            }
                            hitSlop={8}
                            style={styles.menuBtn}
                          >
                            <MoreVertical
                              size={17}
                              strokeWidth={2}
                              color={colors.iconMuted}
                            />
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.reviewStarsRow}>
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= review.rating;
                      return (
                        <Star
                          key={star}
                          size={13}
                          strokeWidth={1.8}
                          color={filled ? STAR_YELLOW : colors.iconMuted}
                          fill={filled ? STAR_YELLOW : "transparent"}
                        />
                      );
                    })}
                  </View>

                  {review.comment ? (
                    <Text
                      style={[styles.comment, { color: colors.textSecondary }]}
                    >
                      {review.comment}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </View>

      <Modal
        visible={openMenuId !== null}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={closeMenu} />

          {menuPosition && openMenuId ? (
            <View
              style={[
                styles.menu,
                {
                  top: menuPosition.y,
                  left: menuPosition.x,
                  backgroundColor: isDark
                    ? colors.surface
                    : colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && { backgroundColor: colors.surfacePressed },
                ]}
                onPress={() => {
                  const found = reviews.find((item) => item.id === openMenuId);
                  if (found) setEditingReview(found);
                  closeMenu();
                }}
              >
                <Pencil size={15} strokeWidth={2} color={colors.icon} />
                <Text style={[styles.menuText, { color: colors.text }]}>
                  Edit Review
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && { backgroundColor: colors.surfacePressed },
                ]}
                onPress={() => handleDelete(openMenuId)}
              >
                <Trash2 size={15} strokeWidth={2} color={colors.danger} />
                <Text style={[styles.menuText, { color: colors.danger }]}>
                  Delete
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 16,
  },
  summaryLeft: {
    alignItems: "center",
    minWidth: 78,
  },
  avgScore: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },
  starsRow: {
    flexDirection: "row",
    gap: 2,
    marginTop: 4,
  },
  totalText: {
    marginTop: 5,
    fontSize: 11.5,
    fontWeight: "500",
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 66,
  },
  barsWrap: {
    flex: 1,
    gap: 5,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  barStar: {
    width: 10,
    fontSize: 11,
    fontWeight: "600",
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
  },
  writeTrigger: {
    height: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  writeTriggerText: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  list: {
    gap: 10,
  },
  reviewCard: {
    padding: 15,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  authorRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 13,
    fontWeight: "700",
  },
  authorInfo: {
    flex: 1,
    minWidth: 0,
  },
  fullName: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.15,
  },
  metaRow: {
    marginTop: 2,
    fontSize: 11.5,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  scoreChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  scoreChipText: {
    fontSize: 12,
    fontWeight: "800",
  },
  menuBtn: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewStarsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  comment: {
    fontSize: 14,
    lineHeight: 21,
  },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 30,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  stateBox: {
    minHeight: 110,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  stateText: {
    fontSize: 13,
  },
  modalRoot: {
    flex: 1,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.18)",
  },
  menu: {
    position: "absolute",
    width: MENU_WIDTH,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  menuText: {
    fontSize: 13.5,
    fontWeight: "600",
  },
});
