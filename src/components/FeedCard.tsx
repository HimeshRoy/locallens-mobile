import { useRouter } from "expo-router";
import {
  Bookmark,
  Heart,
  ImageOff,
  MapPin,
  MessageCircle,
  Send,
  Star,
  VerifiedIcon,
  MoreHorizontal,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import ReportModal from "./safety/ReportModal";

import { favoriteApi } from "@/api/favorite.api";
import { useAppTheme } from "@/hooks/use-theme";
import CollectionPickerModal from "./place/CollectionPickerModal";
import SendPlaceModal from "./chat/SendPlaceModal";

const BRAND_BLUE = "#1D4ED8";

interface FeedCardProps {
  place: any;
  onPress?: () => void;
  onFavorite?: () => void;
}

const getInitials = (fullName?: string, username?: string) => {
  const source = (fullName || username || "").trim();
  if (!source) return "L";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const formatDistance = (distance?: number | null) => {
  if (distance == null || Number.isNaN(Number(distance))) return null;
  const km = Number(distance);
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
};

const formatTime = (dateString?: string) => {
  if (!dateString) return "";

  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.max(
    0,
    Math.floor((now.getTime() - date.getTime()) / 1000),
  );

  if (seconds < 60) return "now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(months / 12)}y`;
};

export default function FeedCard({
  place,
  onPress,
  onFavorite,
}: FeedCardProps) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();

  const heartOverlayScale = useRef(new Animated.Value(0.5)).current;
  const heartOverlayOpacity = useRef(new Animated.Value(0)).current;
  const likeBtnScale = useRef(new Animated.Value(1)).current;

  const [expanded, setExpanded] = useState(false);
  const [isFavorite, setIsFavorite] = useState(Boolean(place.isFavorite));
  const [showHeart, setShowHeart] = useState(false);
  const [showCollections, setShowCollections] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const lastTap = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsFavorite(Boolean(place.isFavorite));
  }, [place.id, place.isFavorite]);

  useEffect(() => {
    return () => {
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
      }
    };
  }, []);

  const accentColor = isDark ? "#FFFFFF" : BRAND_BLUE;

  const description = (place.description ?? "").trim();
  const isLong = description.length > 95;
  const displayText =
    expanded || !isLong ? description : `${description.slice(0, 95).trim()}…`;

  const images = place.images?.length
    ? place.images
    : place.coverImage
      ? [{ id: "cover", imageUrl: place.coverImage }]
      : [];

  const locationParts = [place.city, place.state].filter(Boolean).join(", ");
  const distanceLabel = formatDistance(place.distance);
  const locationSummary = [locationParts, distanceLabel]
    .filter(Boolean)
    .join(" · ");

  const hasRating =
    place.averageRating != null && Number(place.averageRating) > 0;
  const formattedRating = hasRating
    ? Number(place.averageRating).toFixed(1)
    : null;
  const reviewCount = Number(place.totalReviews ?? 0);

  const openPlace = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (place.slug) {
      router.push(`/places/${place.slug}` as any);
    }
  };

  const animateLikeButton = () => {
    Animated.sequence([
      Animated.spring(likeBtnScale, {
        toValue: 1.24,
        stiffness: 420,
        damping: 14,
        useNativeDriver: true,
      }),
      Animated.spring(likeBtnScale, {
        toValue: 1,
        stiffness: 320,
        damping: 18,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleFavorite = async () => {
    if (favoriteLoading) return;

    const previousState = isFavorite;
    const nextState = !previousState;

    setIsFavorite(nextState);
    if (nextState) animateLikeButton();
    setFavoriteLoading(true);

    try {
      if (nextState) {
        await favoriteApi.create(place.id);
      } else {
        await favoriteApi.remove(place.id);
      }
      onFavorite?.();
    } catch (error: any) {
      setIsFavorite(previousState);
      console.log("Favorite Error:", error.response?.data ?? error.message);
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleDoubleTap = async () => {
    setShowHeart(true);

    heartOverlayScale.setValue(0.5);
    heartOverlayOpacity.setValue(0);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(heartOverlayScale, {
          toValue: 1.16,
          duration: 170,
          useNativeDriver: true,
        }),
        Animated.spring(heartOverlayScale, {
          toValue: 1,
          friction: 4,
          tension: 85,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(heartOverlayOpacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.delay(340),
        Animated.timing(heartOverlayOpacity, {
          toValue: 0,
          duration: 210,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      setShowHeart(false);
    });

    if (!isFavorite) {
      await handleFavorite();
    }
  };

  const handleImagePress = () => {
    const now = Date.now();

    if (now - lastTap.current < 280) {
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
      }
      lastTap.current = 0;
      handleDoubleTap();
      return;
    }

    lastTap.current = now;
    singleTapTimer.current = setTimeout(() => {
      openPlace();
      lastTap.current = 0;
    }, 280);
  };

  const handleComment = () => {
    if (!place.slug) return;
    router.push(`/places/${place.slug}?scrollTo=reviews` as any);
  };

  const handleCreatorPress = () => {
    const username = place.createdBy?.username;
    if (!username) return;
    router.push(`/users/${username}` as any);
  };

  const handleShare = async () => {
    if (!place.slug) return;
    const url = `https://locallensai.in/places/${place.slug}`;

    try {
      await Share.share({
        title: `${place.name} on LocalLens`,
        message: `Check out ${place.name} on LocalLens.\n${url}`,
        url,
      });
    } catch (error: any) {
      if (error?.message !== "User did not share") {
        console.log("Share Error:", error);
      }
    }
  };

  const handleImageScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / screenWidth);
    if (index !== imageIndex) {
      setImageIndex(index);
    }
  };

  const mediaHeight = Math.round(screenWidth * 0.9);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      {/* Creator Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleCreatorPress}
          style={styles.headerLeft}
          hitSlop={4}
        >
          {place.createdBy?.avatar ? (
            <Image
              source={{ uri: place.createdBy.avatar }}
              style={[
                styles.avatar,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            />
          ) : (
            <View
              style={[
                styles.avatarFallback,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.avatarInitials, { color: colors.text }]}>
                {getInitials(
                  place.createdBy?.fullName,
                  place.createdBy?.username,
                )}
              </Text>
            </View>
          )}

          <View style={styles.headerInfo}>
            <View style={styles.creatorRow}>
              <Text
                numberOfLines={1}
                style={[styles.creatorName, { color: colors.text }]}
              >
                {place.createdBy?.fullName ||
                  place.createdBy?.username ||
                  "LocalLens Explorer"}
              </Text>

              {place.createdBy?.isVerified ? (
                <View style={styles.verifiedWrap}>
                  <VerifiedIcon
                    size={15}
                    strokeWidth={2}
                    color={isDark ? "#0A0A0A" : "#FFFFFF"}
                    fill={accentColor}
                  />
                </View>
              ) : null}
            </View>

            {locationSummary ? (
              <View style={styles.locationRow}>
                <MapPin size={11} strokeWidth={2} color={colors.textMuted} />
                <Text
                  numberOfLines={1}
                  style={[styles.locationText, { color: colors.textMuted }]}
                >
                  {locationSummary}
                </Text>
              </View>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.headerRight}>
          {place.createdAt ? (
            <Text style={[styles.time, { color: colors.textMuted }]}>
              {formatTime(place.createdAt)}
            </Text>
          ) : null}

          <Pressable
            onPress={() => setShowReportModal(true)}
            hitSlop={10}
            accessibilityLabel="Report place"
            style={styles.moreBtn}
          >
            <MoreHorizontal
              size={18}
              strokeWidth={2}
              color={colors.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {/* Photo Carousel */}
      <View
        style={[
          styles.carousel,
          { width: screenWidth, backgroundColor: colors.surface },
        ]}
      >
        {images.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            onScroll={handleImageScroll}
            scrollEventThrottle={16}
          >
            {images.map((image: any, idx: number) => (
              <Pressable
                key={image.id ?? `${place.id}-img-${idx}`}
                onPress={handleImagePress}
                style={{ width: screenWidth, height: mediaHeight }}
              >
                <Image
                  source={{ uri: image.imageUrl }}
                  style={{
                    width: screenWidth,
                    height: mediaHeight,
                    resizeMode: "cover",
                  }}
                />

                {showHeart ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.heartOverlay,
                      {
                        opacity: heartOverlayOpacity,
                        transform: [{ scale: heartOverlayScale }],
                      },
                    ]}
                  >
                    <Heart
                      size={92}
                      strokeWidth={0}
                      color="#FFFFFF"
                      fill="#EF4444"
                    />
                  </Animated.View>
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Pressable
            onPress={openPlace}
            style={[
              styles.noPhoto,
              {
                width: screenWidth,
                height: Math.round(screenWidth * 0.72),
                backgroundColor: colors.surface,
              },
            ]}
          >
            <ImageOff size={28} strokeWidth={1.6} color={colors.iconMuted} />
            <Text style={[styles.noPhotoText, { color: colors.textMuted }]}>
              No photos added yet
            </Text>
          </Pressable>
        )}

        {/* Top-Right Photo Counter */}
        {images.length > 1 ? (
          <View pointerEvents="none" style={styles.counterPill}>
            <Text style={styles.counterText}>
              {imageIndex + 1}/{images.length}
            </Text>
          </View>
        ) : null}

        {/* Bottom Pagination Dots */}
        {images.length > 1 ? (
          <View pointerEvents="none" style={styles.dotsContainer}>
            {images.map((image: any, index: number) => {
              const active = index === imageIndex;
              return (
                <View
                  key={image.id ?? `dot-${index}`}
                  style={[styles.dot, active && styles.activeDot]}
                />
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Action Row */}
      <View style={styles.actionRow}>
        <View style={styles.leftActions}>
          <Pressable
            onPress={handleFavorite}
            style={styles.actionButton}
            hitSlop={8}
            disabled={favoriteLoading}
            accessibilityLabel={
              isFavorite ? "Remove from favorites" : "Add to favorites"
            }
          >
            <Animated.View style={{ transform: [{ scale: likeBtnScale }] }}>
              <Heart
                size={24}
                strokeWidth={1.9}
                color={isFavorite ? "#EF4444" : colors.icon}
                fill={isFavorite ? "#EF4444" : "transparent"}
              />
            </Animated.View>
          </Pressable>

          <Pressable
            onPress={handleComment}
            style={styles.actionWithCount}
            hitSlop={8}
            accessibilityLabel="View reviews"
          >
            <MessageCircle size={23} strokeWidth={1.9} color={colors.icon} />
            {reviewCount > 0 ? (
              <Text style={[styles.actionCount, { color: colors.text }]}>
                {reviewCount}
              </Text>
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => setShowSendModal(true)}
            style={styles.actionButton}
            hitSlop={8}
            accessibilityLabel="Share place"
          >
            <Send size={22} strokeWidth={1.9} color={colors.icon} />
          </Pressable>
        </View>

        <View style={styles.rightActions}>
          {formattedRating ? (
            <Pressable
              onPress={handleComment}
              style={[
                styles.ratingPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Star
                size={12}
                strokeWidth={2}
                color={colors.text}
                fill={colors.text}
              />
              <Text style={[styles.ratingPillText, { color: colors.text }]}>
                {formattedRating}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => setShowCollections(true)}
            style={styles.actionButton}
            hitSlop={8}
            accessibilityLabel="Save to collection"
          >
            <Bookmark
              size={23}
              strokeWidth={1.9}
              color={colors.icon}
              fill="transparent"
            />
          </Pressable>
        </View>
      </View>

      {/* Place Metadata & Caption */}
      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Pressable onPress={openPlace} style={styles.titlePressable}>
            <Text
              numberOfLines={1}
              style={[styles.title, { color: colors.text }]}
            >
              {place.name}
            </Text>
          </Pressable>

          {place.category?.name ? (
            <View
              style={[
                styles.categoryPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[styles.categoryText, { color: colors.textSecondary }]}
              >
                {place.category.name}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.metaLine, { color: colors.textMuted }]}>
          {reviewCount === 0
            ? "New discovery · Be the first to review"
            : `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}${
                formattedRating ? ` · ${formattedRating} avg` : ""
              }`}
        </Text>

        {description.length > 0 ? (
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {place.createdBy?.username ? (
              <Text
                onPress={handleCreatorPress}
                style={[styles.descriptionAuthor, { color: colors.text }]}
              >
                {place.createdBy.username}{" "}
              </Text>
            ) : null}
            {displayText}
            {isLong ? (
              <Text
                onPress={() => setExpanded((prev) => !prev)}
                style={[styles.moreText, { color: accentColor }]}
              >
                {expanded ? " less" : " more"}
              </Text>
            ) : null}
          </Text>
        ) : null}
      </View>

      <CollectionPickerModal
        visible={showCollections}
        placeId={place.id}
        onClose={() => setShowCollections(false)}
      />
      <SendPlaceModal
        visible={showSendModal}
        place={place}
        onClose={() => setShowSendModal(false)}
        onExternalShare={handleShare}
      />
      <ReportModal
        visible={showReportModal}
        targetType="PLACE"
        targetId={place.id}
        targetLabel={place.name}
        onClose={() => setShowReportModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 18,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 10,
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
    letterSpacing: 0.2,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  creatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  creatorName: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  verifiedWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  locationText: {
    fontSize: 12,
    flexShrink: 1,
  },
  time: {
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 10,
  },
  carousel: {
    position: "relative",
    overflow: "hidden",
  },
  heartOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  counterPill: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "rgba(10, 10, 10, 0.68)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  counterText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  dotsContainer: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
  },
  activeDot: {
    width: 14,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#FFFFFF",
  },
  noPhoto: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  noPhotoText: {
    fontSize: 13,
    fontWeight: "500",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 2,
  },
  leftActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionButton: {
    padding: 6,
  },
  actionWithCount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    padding: 6,
  },
  actionCount: {
    fontSize: 13,
    fontWeight: "600",
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ratingPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  details: {
    paddingHorizontal: 14,
    paddingTop: 4,
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  titlePressable: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  categoryPill: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: "40%",
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "600",
  },
  metaLine: {
    fontSize: 12,
    fontWeight: "500",
  },
  description: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
  },
  descriptionAuthor: {
    fontWeight: "700",
  },
  moreText: {
    fontWeight: "600",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 10,
  },
  moreBtn: {
    padding: 2,
  },
});
