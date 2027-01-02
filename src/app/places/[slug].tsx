import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Clock3,
  ExternalLink,
  Globe,
  Heart,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Share2,
  Star,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { favoriteApi } from "@/api/favorites.api";
import CollectionPickerModal from "@/components/place/CollectionPickerModal";
import DirectionsMap from "@/components/place/DirectionsMap";
import ImageCarousel from "@/components/place/ImageCarousel";
import PlaceReviews from "@/components/place/PlaceReviews";
import { useAppTheme } from "@/hooks/use-theme";
import { useMyFavorites } from "@/hooks/useMyFavorites";
import { usePlace } from "@/hooks/usePlace";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";
const SHEET_OVERLAP = 26;

const PRICE_DISPLAY: Record<string, string> = {
  BUDGET: "Budget",
  MODERATE: "Moderate",
  EXPENSIVE: "Expensive",
  LUXURY: "Luxury",
};

export default function PlaceDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();

  const { slug, scrollTo } = useLocalSearchParams<{
    slug: string;
    scrollTo?: string;
  }>();

  const { data, isLoading, isError, refetch } = usePlace(slug);
  const { data: favoritesData, refetch: refetchFavorites } = useMyFavorites();

  const [saving, setSaving] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [showCollections, setShowCollections] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isHeaderSolid, setIsHeaderSolid] = useState(false);

  const scrollViewRef = useRef<ScrollView>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const reviewsLocalY = useRef(0);
  const headerSolidRef = useRef(false);

  const heroHeight = Math.min(Math.round(width * 0.92), 430);
  const topInset = Math.max(insets.top, 12);
  const headerHeight = topInset + 54;
  const collapseDistance = Math.max(
    heroHeight - SHEET_OVERLAP - headerHeight,
    120,
  );

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const place = data?.data;
  const favorites = favoritesData?.data ?? [];

  const isSaved = place
    ? favorites.some((favorite: any) => favorite.place?.id === place.id)
    : false;

  const hasCoordinates = place?.latitude != null && place?.longitude != null;

  const heroTranslateY = scrollY.interpolate({
    inputRange: [-heroHeight, 0, heroHeight],
    outputRange: [-heroHeight * 0.5, 0, heroHeight * 0.84],
    extrapolateRight: "clamp",
  });

  const heroScale = scrollY.interpolate({
    inputRange: [-heroHeight, 0, heroHeight],
    outputRange: [1.18, 1, 0.95],
    extrapolateRight: "clamp",
  });

  const heroScrimOpacity = scrollY.interpolate({
    inputRange: [0, collapseDistance],
    outputRange: [0, 0.52],
    extrapolate: "clamp",
  });

  const stickyHeaderOpacity = scrollY.interpolate({
    inputRange: [collapseDistance - 44, collapseDistance],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const stickyTitleTranslateY = scrollY.interpolate({
    inputRange: [collapseDistance - 44, collapseDistance],
    outputRange: [8, 0],
    extrapolate: "clamp",
  });

  const floatingBarOpacity = scrollY.interpolate({
    inputRange: [collapseDistance - 56, collapseDistance - 12],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: true,
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const y = event.nativeEvent.contentOffset.y;
        const shouldBeSolid = y >= collapseDistance - 24;
        if (shouldBeSolid !== headerSolidRef.current) {
          headerSolidRef.current = shouldBeSolid;
          setIsHeaderSolid(shouldBeSolid);
        }
      },
    },
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleSave = async () => {
    if (!place || saving) return;

    try {
      setSaving(true);
      if (isSaved) {
        await favoriteApi.remove(place.id);
      } else {
        await favoriteApi.create(place.id);
      }
      await refetchFavorites();
    } catch (error: any) {
      console.log("Favorite Error:", error.response?.data ?? error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!place?.slug) return;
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

  const handleCall = async () => {
    if (!place?.phone) return;
    try {
      await Linking.openURL(`tel:${place.phone}`);
    } catch (error) {
      console.log("Call Error:", error);
    }
  };

  const handleWebsite = async () => {
    if (!place?.website) return;
    const raw = place.website.trim();
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

    try {
      await Linking.openURL(url);
    } catch (error) {
      console.log("Website Error:", error);
    }
  };

  const handleOpenDirections = () => {
    if (!hasCoordinates) {
      Alert.alert(
        "Directions Unavailable",
        "Coordinates are not available for this place yet.",
      );
      return;
    }
    setShowDirections(true);
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await Promise.all([refetch(), refetchFavorites()]);
    } finally {
      setRefreshing(false);
    }
  };

  const getReviewsScrollTarget = () =>
    Math.max(
      0,
      heroHeight - SHEET_OVERLAP + reviewsLocalY.current - headerHeight - 12,
    );

  const scrollToReviews = () => {
    if (reviewsLocalY.current > 0) {
      (scrollViewRef.current as any)?.scrollTo?.({
        y: getReviewsScrollTarget(),
        animated: true,
      });
    }
  };

  useEffect(() => {
    if (scrollTo === "reviews" && place && reviewsLocalY.current > 0) {
      const timer = setTimeout(() => {
        (scrollViewRef.current as any)?.scrollTo?.({
          y: getReviewsScrollTarget(),
          animated: true,
        });
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [scrollTo, place]);

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View
          style={[styles.fallbackTopBar, { borderBottomColor: colors.border }]}
        >
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={[
              styles.fallbackBackBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading place...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !place) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View
          style={[styles.fallbackTopBar, { borderBottomColor: colors.border }]}
        >
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={[
              styles.fallbackBackBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.center}>
          <View
            style={[
              styles.errorIconCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MapPin size={26} strokeWidth={1.7} color={colors.iconMuted} />
          </View>

          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Place not found
          </Text>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            We couldn&apos;t load this place right now.
          </Text>

          <View style={styles.errorActions}>
            <Pressable
              onPress={() => refetch()}
              style={({ pressed }) => [
                styles.retryButton,
                {
                  backgroundColor: accentBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <RefreshCw size={15} strokeWidth={2.2} color={accentFg} />
              <Text style={[styles.retryText, { color: accentFg }]}>
                Try Again
              </Text>
            </Pressable>

            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [
                styles.secondaryOutlineBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text
                style={[styles.secondaryOutlineText, { color: colors.text }]}
              >
                Go Back
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const images: string[] =
    place.images
      ?.map((image: any) => image.imageUrl ?? image.url)
      .filter(Boolean) ?? (place.coverImage ? [place.coverImage] : []);

  const locationParts = [place.city, place.state, place.country].filter(
    Boolean,
  );
  const location = [...new Set(locationParts)].join(", ");
  const rating = Number(place.averageRating ?? 0);
  const totalReviews = Number(place.totalReviews ?? 0);
  const priceLabel = place.priceRange
    ? (PRICE_DISPLAY[String(place.priceRange).toUpperCase()] ??
      String(place.priceRange))
    : null;

  const hasInfoCard = Boolean(
    place.openingHours || place.phone || place.website,
  );
  const cleanWebsite = place.website
    ? String(place.website).replace(/^https?:\/\/(www\.)?/i, "")
    : "";

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Animated.ScrollView
        ref={scrollViewRef as any}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
            colors={[accentBg]}
            progressBackgroundColor={colors.surfaceElevated}
            progressViewOffset={topInset + 12}
          />
        }
      >
        {/* Pinned Parallax Hero Carousel */}
        <Animated.View
          style={[
            styles.heroWrap,
            {
              height: heroHeight,
              transform: [{ translateY: heroTranslateY }, { scale: heroScale }],
            },
          ]}
        >
          <ImageCarousel
            images={images}
            height={heroHeight}
            autoPlay={!isHeaderSolid}
            bottomInset={SHEET_OVERLAP + 14}
          />

          <Animated.View
            pointerEvents="none"
            style={[styles.heroScrim, { opacity: heroScrimOpacity }]}
          />
        </Animated.View>

        {/* Rising Sheet That Glides Cleanly Over the Image */}
        <View
          style={[
            styles.sheetBody,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              ...(Platform.OS === "ios"
                ? { shadowOpacity: isDark ? 0.35 : 0.08 }
                : {}),
            },
          ]}
        >
          {/* Visual Sheet Handle */}
          <View
            style={[
              styles.sheetHandle,
              { backgroundColor: colors.borderStrong },
            ]}
          />

          {/* Category & Price Eyebrow */}
          {place.category?.name || priceLabel ? (
            <View style={styles.eyebrowRow}>
              {place.category?.name ? (
                <View
                  style={[
                    styles.metaTag,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.metaTagText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {place.category.name}
                  </Text>
                </View>
              ) : null}

              {priceLabel ? (
                <View
                  style={[
                    styles.metaTag,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.metaTagText, { color: colors.text }]}>
                    {priceLabel}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Title & Verified Badge */}
          <View style={styles.titleRow}>
            <Text style={[styles.placeName, { color: colors.text }]}>
              {place.name}
            </Text>
            {place.isVerified ? (
              <View style={styles.verifiedWrap}>
                <BadgeCheck size={21} strokeWidth={2.2} color={accentBg} />
              </View>
            ) : null}
          </View>

          {/* Location */}
          {location ? (
            <View style={styles.locationRow}>
              <MapPin size={15} strokeWidth={2} color={colors.textMuted} />
              <Text
                style={[styles.locationText, { color: colors.textSecondary }]}
              >
                {location}
              </Text>
            </View>
          ) : null}

          {/* Quick Stats Strip */}
          <Pressable
            onPress={scrollToReviews}
            style={({ pressed }) => [
              styles.statsStrip,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={styles.statCell}>
              <View style={styles.statValueRow}>
                <Star
                  size={14}
                  strokeWidth={2}
                  color={STAR_YELLOW}
                  fill={STAR_YELLOW}
                />
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {rating > 0 ? rating.toFixed(1) : "New"}
                </Text>
              </View>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                Rating
              </Text>
            </View>

            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.statCell}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {totalReviews}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {totalReviews === 1 ? "Review" : "Reviews"}
              </Text>
            </View>

            {priceLabel ? (
              <>
                <View
                  style={[
                    styles.statDivider,
                    { backgroundColor: colors.border },
                  ]}
                />
                <View style={styles.statCell}>
                  <Text
                    numberOfLines={1}
                    style={[styles.statValue, { color: colors.text }]}
                  >
                    {priceLabel}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                    Price
                  </Text>
                </View>
              </>
            ) : null}
          </Pressable>

          {/* About */}
          {place.description ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                ABOUT
              </Text>
              <Text
                style={[styles.description, { color: colors.textSecondary }]}
              >
                {place.description}
              </Text>
            </View>
          ) : null}

          {/* Grouped Details & Contact Card */}
          {hasInfoCard ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                DETAILS & CONTACT
              </Text>

              <View
                style={[
                  styles.infoGroup,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {place.openingHours ? (
                  <View style={styles.infoRow}>
                    <View
                      style={[
                        styles.infoIcon,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Clock3 size={17} strokeWidth={1.9} color={colors.icon} />
                    </View>
                    <View style={styles.infoBody}>
                      <Text style={[styles.infoTitle, { color: colors.text }]}>
                        Opening Hours
                      </Text>
                      <Text
                        style={[
                          styles.infoSubtitle,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {typeof place.openingHours === "string"
                          ? place.openingHours
                          : "Available on location"}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {place.openingHours && (place.phone || place.website) ? (
                  <View
                    style={[
                      styles.infoDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />
                ) : null}

                {place.phone ? (
                  <Pressable
                    onPress={handleCall}
                    style={({ pressed }) => [
                      styles.infoRow,
                      pressed && { backgroundColor: colors.surfacePressed },
                    ]}
                  >
                    <View
                      style={[
                        styles.infoIcon,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Phone size={17} strokeWidth={1.9} color={colors.icon} />
                    </View>
                    <View style={styles.infoBody}>
                      <Text style={[styles.infoTitle, { color: colors.text }]}>
                        Phone
                      </Text>
                      <Text
                        style={[
                          styles.infoSubtitle,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {place.phone}
                      </Text>
                    </View>
                    <ChevronRight
                      size={17}
                      strokeWidth={2}
                      color={colors.iconMuted}
                    />
                  </Pressable>
                ) : null}

                {place.phone && place.website ? (
                  <View
                    style={[
                      styles.infoDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />
                ) : null}

                {place.website ? (
                  <Pressable
                    onPress={handleWebsite}
                    style={({ pressed }) => [
                      styles.infoRow,
                      pressed && { backgroundColor: colors.surfacePressed },
                    ]}
                  >
                    <View
                      style={[
                        styles.infoIcon,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Globe size={17} strokeWidth={1.9} color={colors.icon} />
                    </View>
                    <View style={styles.infoBody}>
                      <Text style={[styles.infoTitle, { color: colors.text }]}>
                        Website
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.infoSubtitle,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {cleanWebsite}
                      </Text>
                    </View>
                    <ExternalLink
                      size={16}
                      strokeWidth={2}
                      color={colors.iconMuted}
                    />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Reviews Section */}
          <View
            style={styles.section}
            onLayout={(event) => {
              reviewsLocalY.current = event.nativeEvent.layout.y;

              if (scrollTo === "reviews") {
                setTimeout(() => {
                  (scrollViewRef.current as any)?.scrollTo?.({
                    y: getReviewsScrollTarget(),
                    animated: true,
                  });
                }, 120);
              }
            }}
          >
            <View style={styles.reviewsHeadingRow}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                REVIEWS
              </Text>
              <Text style={[styles.sectionCount, { color: colors.textMuted }]}>
                {totalReviews}
              </Text>
            </View>

            <PlaceReviews placeId={place.id} />
          </View>
        </View>
      </Animated.ScrollView>

      {/* Floating Photo Controls */}
      <Animated.View
        pointerEvents={isHeaderSolid ? "none" : "box-none"}
        style={[
          styles.floatingBar,
          {
            top: topInset + 7,
            opacity: floatingBarOpacity,
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.floatingBtn,
            pressed && styles.floatingBtnPressed,
          ]}
        >
          <ArrowLeft size={20} strokeWidth={2.2} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={handleShare}
          hitSlop={10}
          accessibilityLabel="Share place"
          style={({ pressed }) => [
            styles.floatingBtn,
            pressed && styles.floatingBtnPressed,
          ]}
        >
          <Share2 size={18} strokeWidth={2.1} color="#FFFFFF" />
        </Pressable>
      </Animated.View>

      {/* Sticky Solid Header */}
      <Animated.View
        pointerEvents={isHeaderSolid ? "auto" : "none"}
        style={[
          styles.stickyHeader,
          {
            height: headerHeight,
            paddingTop: topInset,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
            opacity: stickyHeaderOpacity,
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.stickyIconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Animated.View
          style={[
            styles.stickyTitleWrap,
            { transform: [{ translateY: stickyTitleTranslateY }] },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[styles.stickyTitle, { color: colors.text }]}
          >
            {place.name}
          </Text>
          {place.isVerified ? (
            <BadgeCheck size={15} strokeWidth={2.2} color={accentBg} />
          ) : null}
        </Animated.View>

        <Pressable
          onPress={handleShare}
          hitSlop={10}
          accessibilityLabel="Share place"
          style={({ pressed }) => [
            styles.stickyIconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Share2 size={17} strokeWidth={2.1} color={colors.text} />
        </Pressable>
      </Animated.View>

      {/* Sticky Bottom Action Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <Pressable
          onPress={handleOpenDirections}
          style={({ pressed }) => [
            styles.directionsBtn,
            {
              backgroundColor: accentBg,
              opacity: !hasCoordinates ? 0.45 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Navigation size={18} strokeWidth={2.2} color={accentFg} />
          <Text style={[styles.directionsBtnText, { color: accentFg }]}>
            Get Directions
          </Text>
        </Pressable>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel={isSaved ? "Remove from saved" : "Save place"}
          style={({ pressed }) => [
            styles.barIconBtn,
            {
              backgroundColor: isSaved
                ? colors.dangerSubtle
                : pressed
                  ? colors.surfacePressed
                  : colors.surface,
              borderColor: isSaved ? colors.danger : colors.border,
            },
          ]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.text} />
          ) : (
            <Heart
              size={20}
              strokeWidth={2}
              color={isSaved ? "#EF4444" : colors.icon}
              fill={isSaved ? "#EF4444" : "transparent"}
            />
          )}
        </Pressable>

        <Pressable
          onPress={() => setShowCollections(true)}
          accessibilityLabel="Add to collection"
          style={({ pressed }) => [
            styles.barIconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Bookmark size={20} strokeWidth={2} color={colors.icon} />
        </Pressable>
      </View>

      <CollectionPickerModal
        visible={showCollections}
        placeId={place.id}
        onClose={() => setShowCollections(false)}
      />

      {hasCoordinates ? (
        <DirectionsMap
          visible={showDirections}
          onClose={() => setShowDirections(false)}
          destinationLat={Number(place.latitude)}
          destinationLng={Number(place.longitude)}
          destinationName={place.name}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroWrap: {
    position: "relative",
    zIndex: 1,
  },
  heroScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#000000",
  },
  floatingBar: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  floatingBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(10, 10, 10, 0.52)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  floatingBtnPressed: {
    opacity: 0.75,
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stickyIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  stickyTitleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginHorizontal: 12,
  },
  stickyTitle: {
    flexShrink: 1,
    fontSize: 15.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  sheetBody: {
    flex: 1,
    position: "relative",
    zIndex: 2,
    marginTop: -SHEET_OVERLAP,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 48,
    ...(Platform.OS === "ios"
      ? {
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: -6 },
          shadowRadius: 16,
        }
      : { elevation: 0 }),
  },
  sheetHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 16,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  metaTag: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metaTagText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  placeName: {
    flex: 1,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  verifiedWrap: {
    paddingTop: 5,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  statsStrip: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 13,
    paddingHorizontal: 6,
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  statValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  statLabel: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: "500",
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 26,
  },
  section: {
    marginTop: 26,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  reviewsHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10,
  },
  description: {
    fontSize: 14.5,
    lineHeight: 23,
  },
  infoGroup: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  infoDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 64,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  infoBody: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },
  infoTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  infoSubtitle: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  directionsBtn: {
    flex: 1,
    height: 50,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  directionsBtnText: {
    fontSize: 15,
    fontWeight: "700",
  },
  barIconBtn: {
    width: 50,
    height: 50,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackTopBar: {
    height: 54,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fallbackBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "500",
  },
  errorIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  errorText: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  errorActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 22,
  },
  retryButton: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryOutlineBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryOutlineText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
