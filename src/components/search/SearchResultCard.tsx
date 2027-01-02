import { useRouter } from "expo-router";
import { ArrowUpRight, BadgeCheck, MapPin, Star } from "lucide-react-native";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface SearchResultCardProps {
  place: any;
  onBeforeNavigate?: () => void;
}

const formatDistance = (distance?: number | null) => {
  if (distance == null || Number.isNaN(Number(distance))) return null;
  const km = Number(distance);
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
};

export default function SearchResultCard({
  place,
  onBeforeNavigate,
}: SearchResultCardProps) {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const accentColor = isDark ? "#FFFFFF" : BRAND_BLUE;

  const locationText = [place.city, place.state].filter(Boolean).join(", ");
  const distanceLabel = formatDistance(place.distance);
  const subtitle = [locationText, distanceLabel].filter(Boolean).join(" · ");

  const hasRating =
    place.averageRating != null && Number(place.averageRating) > 0;
  const formattedRating = hasRating
    ? Number(place.averageRating).toFixed(1)
    : null;
  const reviewCount = Number(place.totalReviews ?? 0);

  const handlePress = () => {
    onBeforeNavigate?.();
    if (place.slug) {
      router.push(`/places/${place.slug}` as any);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? colors.surfacePressed : colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Thumbnail */}
      {place.coverImage ? (
        <Image
          source={{ uri: place.coverImage }}
          style={[
            styles.image,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        />
      ) : (
        <View
          style={[
            styles.imageFallback,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <MapPin size={22} strokeWidth={1.7} color={colors.iconMuted} />
        </View>
      )}

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.titleWrap}>
            <Text
              numberOfLines={1}
              style={[styles.name, { color: colors.text }]}
            >
              {place.name}
            </Text>

            {place.isVerified ? (
              <BadgeCheck size={15} strokeWidth={2.2} color={accentColor} />
            ) : null}
          </View>

          {formattedRating ? (
            <View
              style={[
                styles.ratingBadge,
                {
                  backgroundColor: colors.background,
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
              <Text
                allowFontScaling={false}
                style={[styles.ratingText, { color: colors.text }]}
              >
                {formattedRating}
              </Text>
            </View>
          ) : null}
        </View>

        {subtitle ? (
          <View style={styles.locationRow}>
            <MapPin size={12} strokeWidth={2} color={colors.textMuted} />
            <Text
              numberOfLines={1}
              style={[styles.location, { color: colors.textMuted }]}
            >
              {subtitle}
            </Text>
          </View>
        ) : null}

        <View style={styles.bottomRow}>
          <View style={styles.metaLeft}>
            {place.category?.name ? (
              <View
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: colors.background,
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

            <Text
              numberOfLines={1}
              style={[styles.reviewMeta, { color: colors.textMuted }]}
            >
              {reviewCount > 0
                ? `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`
                : "New place"}
            </Text>
          </View>

          <ArrowUpRight size={16} strokeWidth={2} color={colors.iconMuted} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  image: {
    width: 84,
    height: 84,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    resizeMode: "cover",
  },
  imageFallback: {
    width: 84,
    height: 84,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    minWidth: 0,
    justifyContent: "space-between",
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  titleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 0,
  },
  name: {
    flexShrink: 1,
    fontSize: 15.5,
    fontWeight: "700",
    letterSpacing: -0.25,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ratingText: {
    fontSize: 11.5,
    fontWeight: "700",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  location: {
    flex: 1,
    fontSize: 12.5,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },
  metaLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  categoryPill: {
    maxWidth: "58%",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "600",
  },
  reviewMeta: {
    fontSize: 11.5,
    fontWeight: "500",
    flexShrink: 1,
  },
});
