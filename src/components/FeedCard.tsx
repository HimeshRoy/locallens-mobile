import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  VerifiedIcon,
  Send,
} from "lucide-react-native";
import {
  Animated,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import { favoriteApi } from "../api/favorite.api";
import CollectionPickerModal from "./place/CollectionPickerModal";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface FeedCardProps {
  place: any;
  onPress?: () => void;
  onFavorite?: () => void;
}

const FeedCard = ({ place, onPress, onFavorite }: FeedCardProps) => {
  const router = useRouter();

  const heartScale = useRef(new Animated.Value(0.5)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;

  const [expanded, setExpanded] = useState(false);
  const [isFavorite, setIsFavorite] = useState(Boolean(place.isFavorite));
  const [showHeart, setShowHeart] = useState(false);
  const [showCollections, setShowCollections] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const lastTap = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const description = place.description ?? "";
  const isLong = description.length > 50;

  const displayText =
    expanded || !isLong ? description : `${description.slice(0, 50)}...`;

  const images = place.images?.length
    ? place.images
    : place.coverImage
      ? [{ id: "cover", imageUrl: place.coverImage }]
      : [];

  const handleFavorite = async () => {
    if (favoriteLoading) return;

    const previousState = isFavorite;
    const nextState = !previousState;

    setIsFavorite(nextState);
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

    heartScale.setValue(0.5);
    heartOpacity.setValue(0);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(heartScale, {
          toValue: 1.15,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(heartScale, {
          toValue: 1,
          friction: 4,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),

      Animated.sequence([
        Animated.timing(heartOpacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.delay(350),
        Animated.timing(heartOpacity, {
          toValue: 0,
          duration: 220,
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

    if (now - lastTap.current < 300) {
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
      }

      lastTap.current = 0;
      handleDoubleTap();
      return;
    }

    lastTap.current = now;

    singleTapTimer.current = setTimeout(() => {
      router.push(`/places/${place.slug}` as any);
      lastTap.current = 0;
    }, 300);
  };

  const handleComment = () => {
    router.push(`/places/${place.slug}?scrollTo=reviews` as any);
  };

  const handleCreatorPress = () => {
    const username = place.createdBy?.username;

    if (!username) return;

    router.push(`/users/${username}` as any);
  };

  const handleShare = async () => {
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

  const handleCollection = () => {
    setShowCollections(true);
  };

  const handleImageScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;

    const index = Math.round(offsetX / SCREEN_WIDTH);

    if (index !== imageIndex) {
      setImageIndex(index);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable onPress={handleCreatorPress} style={styles.headerLeft}>
          <Image
            source={{
              uri:
                place.createdBy?.avatar ??
                "https://placehold.co/100x100?text=User",
            }}
            style={styles.avatar}
          />

          <View style={styles.headerInfo}>
            <View style={styles.creatorRow}>
              <Text style={styles.creatorName}>
                {place.createdBy?.fullName}
              </Text>

              {place.createdBy?.isVerified && (
                <View style={styles.verifiedBadge}>
                  <Text><VerifiedIcon strokeWidth={2} color="#ffffff" fill={"#2563eb"}/></Text>
                </View>
              )}
            </View>

            <Text style={styles.placeName}>{place.name}</Text>

            <View style={styles.locationRow}>
              <MapPin size={12} strokeWidth={2} color="#71717a" />

              <Text style={styles.locationText}>
                {place.city}, {place.state}
                {place.distance != null && (
                  <>
                    {" • "}

                    {place.distance < 1
                      ? `${Math.round(place.distance * 1000)} m`
                      : `${place.distance.toFixed(1)} km`}
                  </>
                )}
              </Text>
            </View>
          </View>
        </Pressable>

        <Text style={styles.time}>{formatTime(place.createdAt)}</Text>
      </View>

      <View style={styles.carousel}>
        {images.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            onScroll={handleImageScroll}
            scrollEventThrottle={16}
          >
            {images.map((image: any) => (
              <Pressable
                key={image.id}
                onPress={handleImagePress}
                style={styles.imagePressable}
              >
                <Image
                  source={{
                    uri: image.imageUrl,
                  }}
                  style={styles.placeImage}
                />

                {showHeart && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.heartOverlay,
                      {
                        opacity: heartOpacity,
                        transform: [
                          {
                            scale: heartScale,
                          },
                        ],
                      },
                    ]}
                  >
                    <Heart
                      size={96}
                      strokeWidth={0}
                      color="#ffffff"
                      fill="#ef4444"
                    />
                  </Animated.View>
                )}
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Pressable onPress={onPress} style={styles.noPhoto}>
            <Text style={styles.noPhotoText}>No Photos</Text>
          </Pressable>
        )}

        {images.length > 1 && (
          <View pointerEvents="none" style={styles.dotsContainer}>
            {images.map((image: any, index: number) => (
              <View
                key={image.id}
                style={[styles.dot, index === imageIndex && styles.activeDot]}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.actionRow}>
        <View style={styles.leftActions}>
          <Pressable
            onPress={handleFavorite}
            style={styles.actionButton}
            hitSlop={8}
            disabled={favoriteLoading}
          >
            <Heart
              size={27}
              strokeWidth={1.7}
              color={isFavorite ? "#ef4444" : "#18181b"}
              fill={isFavorite ? "#ef4444" : "transparent"}
            />
          </Pressable>

          <Pressable
            onPress={handleComment}
            style={styles.actionButton}
            hitSlop={8}
          >
            <MessageCircle size={26} strokeWidth={1.7} color="#18181b" />
          </Pressable>

          <Pressable
            onPress={handleShare}
            style={styles.actionButton}
            hitSlop={8}
          >
            <Send size={26} strokeWidth={1.7} color="#18181b" />
          </Pressable>
        </View>

        <Pressable
          onPress={handleCollection}
          style={styles.actionButton}
          hitSlop={8}
        >
          <Bookmark
            size={27}
            strokeWidth={1.7}
            color="#18181b"
            fill="transparent"
          />
        </Pressable>
      </View>

      <View style={styles.details}>
        <View style={styles.ratingRow}>
          <Text style={styles.reviewCount}>
            {place.totalReviews ?? 0} reviews
          </Text>

          <Text style={styles.separator}>•</Text>

          <Text style={styles.rating}>
            {place.averageRating
              ? `${place.averageRating} average`
              : "New place"}
          </Text>
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {place.name}
          </Text>

          <View style={styles.category}>
            <Text style={styles.categoryText}>{place.category?.name}</Text>
          </View>
        </View>

        {description.length > 0 && (
          <Text style={styles.description}>
            <Pressable onPress={handleCreatorPress}>
              <Text style={styles.descriptionName}>
                {place.createdBy?.username}{" "}
              </Text>
            </Pressable>

            {displayText}

            {isLong && (
              <Text style={styles.more} onPress={() => setExpanded(!expanded)}>
                {expanded ? " less" : " more"}
              </Text>
            )}
          </Text>
        )}
      </View>

      <CollectionPickerModal
        visible={showCollections}
        placeId={place.id}
        onClose={() => setShowCollections(false)}
      />
    </View>
  );
};

const formatTime = (dateString: string) => {
  if (!dateString) {
    return "";
  }

  const date = new Date(dateString);
  const now = new Date();

  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) {
    return "now";
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h`;
  }

  const days = Math.floor(hours / 24);

  if (days < 30) {
    return `${days}d`;
  }

  const months = Math.floor(days / 30);

  return `${months}mo`;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
    paddingBottom: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
  },

  headerLeft: {
    flexDirection: "row",
    flex: 1,
    alignItems: "center",
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 11,
  },

  headerInfo: {
    flex: 1,
  },

  creatorRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  creatorName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  verifiedBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 5,
  },

  verifiedText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
  },

  placeName: {
    fontSize: 13,
    fontWeight: "500",
    color: "#3f3f46",
    marginTop: 1,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 3,
  },

  locationText: {
    fontSize: 11,
    color: "#71717a",
    marginLeft: 3,
  },

  time: {
    fontSize: 11,
    fontWeight: "500",
    color: "#a1a1aa",
    marginLeft: 8,
  },

  carousel: {
    width: SCREEN_WIDTH,
    position: "relative",
    overflow: "hidden",
  },

  imagePressable: {
    width: SCREEN_WIDTH,
    position: "relative",
  },

  placeImage: {
    width: SCREEN_WIDTH,
    aspectRatio: 4 / 3,
    resizeMode: "cover",
  },

  heartOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },

  dotsContainer: {
    position: "absolute",
    bottom: 10,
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
    backgroundColor: "rgba(255,255,255,0.55)",
  },

  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ffffff",
  },

  noPhoto: {
    width: SCREEN_WIDTH,
    aspectRatio: 4 / 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  noPhotoText: {
    fontSize: 14,
    color: "#a1a1aa",
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 8,
  },

  leftActions: {
    flexDirection: "row",
    alignItems: "center",
  },

  actionButton: {
    padding: 7,
    marginRight: 2,
  },

  details: {
    paddingHorizontal: 16,
    paddingTop: 2,
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 7,
  },

  reviewCount: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
  },

  separator: {
    fontSize: 13,
    color: "#a1a1aa",
    marginHorizontal: 5,
  },

  rating: {
    fontSize: 13,
    fontWeight: "500",
    color: "#52525b",
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 4,
  },

  title: {
    fontSize: 17,
    fontWeight: "600",
    color: "#18181b",
    marginRight: 8,
    maxWidth: "65%",
  },

  category: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  categoryIcon: {
    fontSize: 11,
    marginRight: 4,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#2563eb",
  },

  description: {
    fontSize: 14,
    lineHeight: 20,
    color: "#3f3f46",
  },

  descriptionName: {
    fontWeight: "700",
    color: "#18181b",
  },

  more: {
    color: "#2563eb",
    fontWeight: "500",
  },
});

export default FeedCard;
