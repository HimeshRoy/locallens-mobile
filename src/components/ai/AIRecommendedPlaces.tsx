import { useRouter } from "expo-router";
import {
  ArrowUpRight,
  BadgeCheck,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react-native";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";

interface AIRecommendedPlacesProps {
  places: any[];
}

export default function AIRecommendedPlaces({
  places,
}: AIRecommendedPlacesProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();

  if (!places || places.length === 0) {
    return null;
  }

  const accentColor = isDark ? "#FFFFFF" : BRAND_BLUE;
  const isSingle = places.length === 1;
  const cardWidth = isSingle
    ? width - 32
    : Math.min(Math.round(width * 0.68), 258);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Sparkles size={13} strokeWidth={2.2} color={accentColor} />
          <Text style={[styles.headerLabel, { color: colors.textMuted }]}>
            RECOMMENDED PLACES
          </Text>
        </View>
        <Text style={[styles.headerCount, { color: colors.textMuted }]}>
          {places.length} {places.length === 1 ? "pick" : "picks"}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={!isSingle ? cardWidth + 10 : undefined}
        decelerationRate="fast"
        contentContainerStyle={styles.rail}
      >
        {places.map((place, idx) => {
          const rating = Number(place.averageRating ?? 0);
          const location = [place.city, place.state].filter(Boolean).join(", ");

          return (
            <Pressable
              key={place.id ?? `${place.slug}-${idx}`}
              onPress={() => {
                if (place.slug) {
                  router.push(`/places/${place.slug}` as any);
                }
              }}
              style={({ pressed }) => [
                styles.card,
                {
                  width: cardWidth,
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Cover Image */}
              <View
                style={[
                  styles.mediaWrap,
                  { backgroundColor: colors.background },
                ]}
              >
                {place.coverImage ? (
                  <Image
                    source={{ uri: place.coverImage }}
                    style={styles.image}
                  />
                ) : (
                  <View style={styles.fallback}>
                    <MapPin
                      size={22}
                      strokeWidth={1.7}
                      color={colors.iconMuted}
                    />
                  </View>
                )}

                {place.category?.name ? (
                  <View style={styles.catBadge}>
                    <Text numberOfLines={1} style={styles.catBadgeText}>
                      {place.category.name}
                    </Text>
                  </View>
                ) : null}

                {rating > 0 ? (
                  <View style={styles.ratingBadge}>
                    <Star
                      size={10}
                      strokeWidth={2}
                      color={STAR_YELLOW}
                      fill={STAR_YELLOW}
                    />
                    <Text
                      allowFontScaling={false}
                      style={styles.ratingBadgeText}
                    >
                      {rating.toFixed(1)}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Card Details */}
              <View style={styles.body}>
                <View style={styles.titleRow}>
                  <Text
                    numberOfLines={1}
                    style={[styles.name, { color: colors.text }]}
                  >
                    {place.name}
                  </Text>
                  {place.isVerified ? (
                    <BadgeCheck
                      size={14}
                      strokeWidth={2.2}
                      color={accentColor}
                    />
                  ) : null}
                </View>

                <View style={styles.footerRow}>
                  <View style={styles.locWrap}>
                    <MapPin
                      size={11}
                      strokeWidth={2}
                      color={colors.textMuted}
                    />
                    <Text
                      numberOfLines={1}
                      style={[styles.location, { color: colors.textMuted }]}
                    >
                      {location || "View details"}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.openCircle,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <ArrowUpRight
                      size={13}
                      strokeWidth={2.2}
                      color={colors.icon}
                    />
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  headerLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  headerCount: {
    fontSize: 11,
    fontWeight: "600",
  },
  rail: {
    gap: 10,
    paddingRight: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  mediaWrap: {
    width: "100%",
    height: 124,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  fallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  catBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    maxWidth: "65%",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.68)",
  },
  catBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  ratingBadge: {
    position: "absolute",
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.72)",
  },
  ratingBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  body: {
    padding: 11,
    gap: 7,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  name: {
    flexShrink: 1,
    fontSize: 14.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  locWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
  location: {
    flex: 1,
    fontSize: 12,
  },
  openCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
});
