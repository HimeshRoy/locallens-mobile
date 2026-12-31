import {
  Bookmark,
  CheckCircle2,
  Clock3,
  Globe,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Star,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";

import Navbar from "../../components/Navbar";
import ImageCarousel from "../../components/place/ImageCarousel";
import DirectionsMap from "../../components/place/DirectionsMap";
import PlaceReviews from "../../components/place/PlaceReviews";
import CollectionPickerModal from "../../components/place/CollectionPickerModal";

import { usePlace } from "../../hooks/usePlace";
import { favoriteApi } from "../../api/favorites.api";
import { useMyFavorites } from "../../hooks/useMyFavorites";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PlaceDetailsScreen() {
  const router = useRouter();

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

  const scrollViewRef = useRef<ScrollView>(null);
  const reviewsSectionY = useRef(0);

  const place = data?.data;

  const favorites = favoritesData?.data ?? [];

  const isSaved = place
    ? favorites.some((favorite: any) => favorite.place?.id === place.id)
    : false;

  const handleSave = async () => {
    if (!place || saving) {
      return;
    }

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

  const handleCall = async () => {
    if (!place?.phone) {
      return;
    }

    try {
      await Linking.openURL(`tel:${place.phone}`);
    } catch (error) {
      console.log("Call Error:", error);
    }
  };

  const handleWebsite = async () => {
    if (!place?.website) {
      return;
    }

    try {
      await Linking.openURL(place.website);
    } catch (error) {
      console.log("Website Error:", error);
    }
  };

  const handleCollection = () => {
    setShowCollections(true);
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await Promise.all([refetch(), refetchFavorites()]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (scrollTo === "reviews" && place && reviewsSectionY.current > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          y: reviewsSectionY.current,
          animated: true,
        });
      }, 300);
    }
  }, [scrollTo, place]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />

          <Text style={styles.loadingText}>Loading place...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !place) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.errorContainer}>
          <MapPin size={38} strokeWidth={1.5} color="#a1a1aa" />

          <Text style={styles.errorTitle}>Place not found</Text>

          <Text style={styles.errorText}>
            We couldn't load this place right now.
          </Text>

          <View style={styles.errorActions}>
            <Pressable style={styles.retryButton} onPress={() => refetch()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>

            <Pressable
              style={styles.backButtonError}
              onPress={() => router.back()}
            >
              <Text style={styles.backButtonErrorText}>Go Back</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const images = place.images?.map((image: any) => image.imageUrl) ?? [];

  const locationParts = [place.city, place.state, place.country].filter(
    Boolean,
  );

  const location = [...new Set(locationParts)].join(", ");

  const rating = Number(place.averageRating ?? 0);

  const totalReviews = place.totalReviews ?? 0;

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
            colors={["#2563eb"]}
          />
        }
      >
        <View style={styles.heroContainer}>
          <ImageCarousel images={images} />
        </View>

        <View style={styles.details}>
          <View style={styles.titleRow}>
            <View style={styles.titleContainer}>
              <View style={styles.nameRow}>
                <Text style={styles.placeName} numberOfLines={2}>
                  {place.name}
                </Text>

                {place.isVerified && (
                  <CheckCircle2 size={21} strokeWidth={2.2} color="#2563eb" />
                )}
              </View>

              {place.category?.name ? (
                <Text style={styles.category}>{place.category.name}</Text>
              ) : null}
            </View>

            {place.priceRange ? (
              <View style={styles.priceBadge}>
                <Text style={styles.priceText}>{place.priceRange}</Text>
              </View>
            ) : null}
          </View>

          {location ? (
            <View style={styles.locationRow}>
              <MapPin size={17} strokeWidth={1.8} color="#71717a" />

              <Text style={styles.locationText} numberOfLines={2}>
                {location}
              </Text>
            </View>
          ) : null}

          <View style={styles.ratingRow}>
            <View style={styles.ratingBadge}>
              <Star size={16} strokeWidth={2} color="#18181b" fill="#18181b" />

              <Text style={styles.ratingValue}>{rating.toFixed(1)}</Text>
            </View>

            <Text style={styles.reviewCount}>
              {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              style={styles.primaryAction}
              onPress={() => setShowDirections(true)}
            >
              <Navigation size={19} strokeWidth={2} color="#ffffff" />

              <Text style={styles.primaryActionText}>Get Directions</Text>
            </Pressable>

            {place.phone ? (
              <Pressable style={styles.secondaryAction} onPress={handleCall}>
                <Phone size={18} strokeWidth={1.8} color="#18181b" />

                <Text style={styles.secondaryActionText}>Call</Text>
              </Pressable>
            ) : null}

            {place.website ? (
              <Pressable style={styles.secondaryAction} onPress={handleWebsite}>
                <Globe size={18} strokeWidth={1.8} color="#18181b" />

                <Text style={styles.secondaryActionText}>Website</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.utilityRow}>
            <Pressable
              style={[styles.utilityButton, isSaved && styles.savedButton]}
              onPress={handleSave}
              disabled={saving}
            >
              <Heart
                size={21}
                strokeWidth={1.9}
                color={isSaved ? "#ef4444" : "#18181b"}
                fill={isSaved ? "#ef4444" : "transparent"}
              />

              <Text style={[styles.utilityText, isSaved && styles.savedText]}>
                {saving ? "Saving..." : isSaved ? "Saved" : "Save"}
              </Text>
            </Pressable>

            <Pressable style={styles.utilityButton} onPress={handleCollection}>
              <Bookmark size={21} strokeWidth={1.8} color="#18181b" />

              <Text style={styles.utilityText}>Collection</Text>
            </Pressable>
          </View>

          {place.openingHours ? (
            <View style={styles.infoCard}>
              <View style={styles.infoIcon}>
                <Clock3 size={19} strokeWidth={1.8} color="#18181b" />
              </View>

              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Opening Hours</Text>

                <Text style={styles.infoText}>
                  {typeof place.openingHours === "string"
                    ? place.openingHours
                    : "See opening hours"}
                </Text>
              </View>
            </View>
          ) : null}

          {place.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>

              <Text style={styles.description}>{place.description}</Text>
            </View>
          ) : null}

          {place.phone || place.website ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Contact</Text>

              {place.phone ? (
                <Pressable style={styles.contactRow} onPress={handleCall}>
                  <Phone size={18} strokeWidth={1.8} color="#71717a" />

                  <Text style={styles.contactText}>{place.phone}</Text>
                </Pressable>
              ) : null}

              {place.website ? (
                <Pressable style={styles.contactRow} onPress={handleWebsite}>
                  <Globe size={18} strokeWidth={1.8} color="#71717a" />

                  <Text style={styles.contactText} numberOfLines={1}>
                    {place.website}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View
            style={styles.section}
            onLayout={(event) => {
              const y = event.nativeEvent.layout.y;

              reviewsSectionY.current = y;

              if (scrollTo === "reviews") {
                setTimeout(() => {
                  scrollViewRef.current?.scrollTo({
                    y,
                    animated: true,
                  });
                }, 100);
              }
            }}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Reviews</Text>

              <Text style={styles.sectionCount}>{totalReviews}</Text>
            </View>

            <PlaceReviews placeId={place.id} />
          </View>
        </View>
      </ScrollView>

      <CollectionPickerModal
        visible={showCollections}
        placeId={place.id}
        onClose={() => setShowCollections(false)}
      />

      {place.latitude != null && place.longitude != null && (
        <DirectionsMap
          visible={showDirections}
          onClose={() => setShowDirections(false)}
          destinationLat={Number(place.latitude)}
          destinationLng={Number(place.longitude)}
          destinationName={place.name}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  content: {
    paddingBottom: 40,
  },

  heroContainer: {
    width: "100%",
    position: "relative",
  },

  details: {
    paddingHorizontal: 16,
    paddingTop: 17,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },

  titleContainer: {
    flex: 1,
    minWidth: 0,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  placeName: {
    flexShrink: 1,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "700",
    color: "#18181b",
  },

  category: {
    marginTop: 5,
    fontSize: 14,
    fontWeight: "500",
    color: "#71717a",
  },

  priceBadge: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#f4f4f5",
  },

  priceText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#18181b",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 12,
  },

  locationText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: "#52525b",
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 13,
  },

  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: "#f4f4f5",
  },

  ratingValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  reviewCount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#71717a",
  },

  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },

  primaryAction: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: "#2563eb",
  },

  primaryActionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },

  secondaryAction: {
    minHeight: 48,
    minWidth: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 13,
    backgroundColor: "#ffffff",
  },

  secondaryActionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#18181b",
  },

  utilityRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 10,
  },

  utilityButton: {
    flex: 1,
    minHeight: 51,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 13,
    backgroundColor: "#ffffff",
  },

  savedButton: {
    borderColor: "#fecaca",
    backgroundColor: "#fff1f2",
  },

  utilityText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  savedText: {
    color: "#ef4444",
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#fafafa",
  },

  infoIcon: {
    width: 39,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#ffffff",
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
  },

  infoText: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
    color: "#71717a",
  },

  section: {
    marginTop: 29,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#18181b",
  },

  sectionCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#71717a",
  },

  description: {
    marginTop: 1,
    fontSize: 14,
    lineHeight: 23,
    color: "#52525b",
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 13,
  },

  contactText: {
    flex: 1,
    fontSize: 14,
    color: "#3f3f46",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#71717a",
  },

  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  errorTitle: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  errorText: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    color: "#71717a",
  },

  errorActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
  },

  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },

  retryText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },

  backButtonError: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 10,
    backgroundColor: "#ffffff",
  },

  backButtonErrorText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#18181b",
  },
});
