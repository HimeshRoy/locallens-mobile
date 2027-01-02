import {
  Camera,
  Map as MapLibreMap,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import { router } from "expo-router";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  List,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Star,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { placesApi } from "@/api/places.api";
import DirectionsMap from "@/components/place/DirectionsMap";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const DEFAULT_CENTER: [number, number] = [78.9629, 20.5937];

interface Place {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude: number;
  longitude: number;
  coverImage?: string | null;
  averageRating?: number;
  totalReviews?: number;
  isVerified?: boolean;
  category?: {
    id?: string;
    name?: string;
    slug?: string;
  } | null;
}

interface UserCoords {
  latitude: number;
  longitude: number;
}

type ListSort = "nearest" | "rating";

const CATEGORY_COLORS: Record<string, string> = {
  cafe: "#D97706",
  restaurant: "#DC2626",
  hotel: "#7C3AED",
  shopping: "#DB2777",
  park: "#16A34A",
  tourist: "#0284C7",
  entertainment: "#EA580C",
};

const getDistanceKm = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) => {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatDistanceKm = (km: number | null) => {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
};

export default function ExploreMap() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();

  const cameraRef = useRef<CameraRef>(null);
  const hasFittedInitialRef = useRef(false);

  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [directionsPlace, setDirectionsPlace] = useState<Place | null>(null);
  const [userCoords, setUserCoords] = useState<UserCoords | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [listVisible, setListVisible] = useState(false);
  const [listSort, setListSort] = useState<ListSort>("rating");

  const cardAnim = useRef(new Animated.Value(0)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const topOffset = Math.max(insets.top, 12) + 4;
  const bottomOffset = Math.max(insets.bottom, 14);

  const loadPlaces = useCallback(async (isRefresh = false) => {
    try {
      setError("");
      if (isRefresh) setRefreshing(true);

      const response = await placesApi.getAll({
        page: 1,
        limit: 100,
      });

      const data = response?.data;
      const validPlaces: Place[] = Array.isArray(data)
        ? data.filter((place: Place) => {
            const lat = Number(place.latitude);
            const lng = Number(place.longitude);
            return (
              Number.isFinite(lat) &&
              Number.isFinite(lng) &&
              lat >= -90 &&
              lat <= 90 &&
              lng >= -180 &&
              lng <= 180
            );
          })
        : [];

      setPlaces(validPlaces);
    } catch (err: any) {
      console.log(
        "Explore map places error:",
        err?.response?.data || err?.message || err,
      );
      setError(
        err?.response?.data?.message ||
          "Unable to load places right now. Check your connection.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Silently fetch user location if permission was already granted
  useEffect(() => {
    let mounted = true;
    const initSilentLocation = async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== "granted") return;

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (mounted) {
          setUserCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          setListSort("nearest");
        }
      } catch {
        // Optional silent prefetch
      }
    };

    loadPlaces(false);
    initSilentLocation();

    return () => {
      mounted = false;
    };
  }, [loadPlaces]);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    places.forEach((place) => {
      if (place.category?.name) unique.add(place.category.name);
    });
    return ["All", ...Array.from(unique)];
  }, [places]);

  const filteredPlaces = useMemo(() => {
    const query = search.trim().toLowerCase();

    return places.filter((place) => {
      const matchesSearch =
        !query ||
        place.name?.toLowerCase().includes(query) ||
        place.city?.toLowerCase().includes(query) ||
        place.state?.toLowerCase().includes(query) ||
        place.category?.name?.toLowerCase().includes(query);

      const matchesCategory =
        activeCategory === "All" ||
        place.category?.name?.toLowerCase() === activeCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [places, search, activeCategory]);

  const sortedPlaces = useMemo(() => {
    const copy = [...filteredPlaces];
    if (listSort === "nearest" && userCoords) {
      return copy.sort((a, b) => {
        const da = getDistanceKm(
          userCoords.latitude,
          userCoords.longitude,
          Number(a.latitude),
          Number(a.longitude),
        );
        const db = getDistanceKm(
          userCoords.latitude,
          userCoords.longitude,
          Number(b.latitude),
          Number(b.longitude),
        );
        return da - db;
      });
    }
    return copy.sort((a, b) => {
      const ra = Number(a.averageRating ?? 0);
      const rb = Number(b.averageRating ?? 0);
      if (rb !== ra) return rb - ra;
      return Number(b.totalReviews ?? 0) - Number(a.totalReviews ?? 0);
    });
  }, [filteredPlaces, listSort, userCoords]);

  // Clear selection if current filter hides the selected place
  useEffect(() => {
    if (
      selectedPlace &&
      !filteredPlaces.some((p) => p.id === selectedPlace.id)
    ) {
      setSelectedPlace(null);
    }
  }, [filteredPlaces, selectedPlace]);

  // Animate preview card entrance on selection
  useEffect(() => {
    if (!selectedPlace) {
      cardAnim.setValue(0);
      return;
    }
    cardAnim.setValue(0);
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [selectedPlace?.id, cardAnim]);

  const fitPlacesInView = useCallback((list: Place[]) => {
    const cam = cameraRef.current as any;
    if (!cam || !list.length) return;

    if (list.length === 1) {
      cam.flyTo?.({
        center: [Number(list[0].longitude), Number(list[0].latitude)],
        zoom: 13.5,
        duration: 650,
      });
      return;
    }

    let minLng = Number(list[0].longitude);
    let maxLng = minLng;
    let minLat = Number(list[0].latitude);
    let maxLat = minLat;

    for (const p of list) {
      const lng = Number(p.longitude);
      const lat = Number(p.latitude);
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }

    if (typeof cam.fitBounds === "function") {
      cam.fitBounds([minLng, minLat], [maxLng, maxLat], [150, 48, 200, 48], 700);
    } else {
      cam.flyTo?.({
        center: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
        zoom: 6,
        duration: 700,
      });
    }
  }, []);

  // Auto-fit once initial places load
  useEffect(() => {
    if (!loading && filteredPlaces.length > 0 && !hasFittedInitialRef.current) {
      hasFittedInitialRef.current = true;
      const timer = setTimeout(() => fitPlacesInView(filteredPlaces), 220);
      return () => clearTimeout(timer);
    }
  }, [loading, filteredPlaces, fitPlacesInView]);

  const focusPlace = (place: Place) => {
    Keyboard.dismiss();
    setSelectedPlace(place);
    cameraRef.current?.flyTo({
      center: [Number(place.longitude), Number(place.latitude)],
      zoom: 14.5,
      duration: 600,
    });
  };

  const handleLocateMe = async () => {
    if (locating) return;
    try {
      setLocating(true);
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert(
          "Location Permission",
          "Allow location access to find places near you.",
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      setUserCoords(coords);
      setListSort("nearest");

      cameraRef.current?.flyTo({
        center: [coords.longitude, coords.latitude],
        zoom: 13.5,
        duration: 700,
      });
    } catch {
      Alert.alert("Location Error", "Unable to get your current position.");
    } finally {
      setLocating(false);
    }
  };

  const handleStepPlace = (delta: -1 | 1) => {
    if (!selectedPlace || sortedPlaces.length <= 1) return;
    const currentIdx = sortedPlaces.findIndex((p) => p.id === selectedPlace.id);
    if (currentIdx === -1) return;
    const nextIdx =
      (currentIdx + delta + sortedPlaces.length) % sortedPlaces.length;
    focusPlace(sortedPlaces[nextIdx]);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const openPlace = (place: Place) => {
    router.push(`/places/${place.slug}` as any);
  };

  const getPinColor = (place: Place) => {
    const slug = place.category?.slug?.toLowerCase() ?? "";
    return CATEGORY_COLORS[slug] || BRAND_BLUE;
  };

  const selectedIndex = selectedPlace
    ? sortedPlaces.findIndex((p) => p.id === selectedPlace.id)
    : -1;

  const selectedDistanceLabel =
    selectedPlace && userCoords
      ? formatDistanceKm(
          getDistanceKm(
            userCoords.latitude,
            userCoords.longitude,
            Number(selectedPlace.latitude),
            Number(selectedPlace.longitude),
          ),
        )
      : null;

  const initialCenter: [number, number] =
    filteredPlaces.length > 0
      ? [Number(filteredPlaces[0].longitude), Number(filteredPlaces[0].latitude)]
      : DEFAULT_CENTER;

  const cardTranslateY = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [22, 0],
  });

  if (loading) {
    return (
      <View
        style={[styles.loadingScreen, { backgroundColor: colors.background }]}
      >
        <StatusBar
          barStyle={isDark ? "light-content" : "dark-content"}
          backgroundColor="transparent"
          translucent
        />
        <ActivityIndicator size="large" color={accentBg} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading explore map...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />

      {/* Full-Bleed MapLibre Canvas */}
      <MapLibreMap
        style={styles.map}
        mapStyle={MAP_STYLE}
        attribution
        compass={false}
        onPress={() => {
          Keyboard.dismiss();
          if (selectedPlace) setSelectedPlace(null);
        }}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{
            center: initialCenter,
            zoom: filteredPlaces.length ? 5 : 4,
          }}
        />

        {/* User Live Location Dot */}
        {userCoords ? (
          <Marker
            id="explore-user-location"
            lngLat={[userCoords.longitude, userCoords.latitude]}
          >
            <View style={styles.userHalo}>
              <View style={styles.userDot} />
            </View>
          </Marker>
        ) : null}

        {/* Place Pins */}
        {filteredPlaces.map((place) => {
          const isSelected = selectedPlace?.id === place.id;
          const pinColor = getPinColor(place);

          return (
            <Marker
              key={place.id}
              id={`place-${place.id}`}
              lngLat={[Number(place.longitude), Number(place.latitude)]}
              onPress={() => focusPlace(place)}
            >
              <View style={styles.pinWrap}>
                <View
                  style={[
                    styles.pinCircle,
                    {
                      backgroundColor: isSelected ? BRAND_BLUE : pinColor,
                      borderColor: "#FFFFFF",
                      transform: [{ scale: isSelected ? 1.22 : 1 }],
                    },
                    isSelected && styles.pinCircleActive,
                  ]}
                >
                  <MapPin
                    size={isSelected ? 17 : 15}
                    color="#FFFFFF"
                    strokeWidth={2.4}
                  />
                </View>
                <View
                  style={[
                    styles.pinStem,
                    { backgroundColor: isSelected ? BRAND_BLUE : pinColor },
                  ]}
                />
              </View>
            </Marker>
          );
        })}
      </MapLibreMap>

      {/* Floating Top Search + Category Bar */}
      <View
        pointerEvents="box-none"
        style={[styles.topOverlay, { top: topOffset }]}
      >
        <View
          style={[
            styles.searchPill,
            {
              backgroundColor: colors.background,
              borderColor: searchFocused ? accentBg : colors.border,
            },
          ]}
        >
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            accessibilityLabel="Go back"
            style={({ pressed }) => [
              styles.backBtn,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
              },
            ]}
          >
            <ArrowLeft size={18} strokeWidth={2.2} color={colors.text} />
          </Pressable>

          <Search size={16} strokeWidth={2} color={colors.iconMuted} />

          <TextInput
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Search places, cities..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]}
          />

          {search.length > 0 ? (
            <Pressable
              onPress={() => setSearch("")}
              hitSlop={10}
              accessibilityLabel="Clear search"
              style={[
                styles.clearCircle,
                { backgroundColor: colors.borderStrong },
              ]}
            >
              <X
                size={11}
                strokeWidth={2.6}
                color={isDark ? "#0A0A0A" : "#FFFFFF"}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Horizontal Category Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.categoryRail}
        >
          {categories.map((category) => {
            const active = activeCategory === category;
            return (
              <Pressable
                key={category}
                onPress={() => setActiveCategory(category)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? accentBg : colors.background,
                    borderColor: active ? accentBg : colors.border,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.catChipText,
                    {
                      color: active ? accentFg : colors.textSecondary,
                      fontWeight: active ? "700" : "600",
                    },
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Right-Side Map Utility FABs */}
      <View
        pointerEvents="box-none"
        style={[
          styles.fabStack,
          { bottom: selectedPlace ? bottomOffset + 206 : bottomOffset + 74 },
        ]}
      >
        <Pressable
          onPress={handleLocateMe}
          disabled={locating}
          accessibilityLabel="Center on my location"
          style={({ pressed }) => [
            styles.fabBtn,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              opacity: pressed ? 0.82 : 1,
            },
          ]}
        >
          {locating ? (
            <ActivityIndicator size="small" color={accentBg} />
          ) : (
            <LocateFixed
              size={19}
              strokeWidth={2.1}
              color={userCoords ? accentBg : colors.icon}
            />
          )}
        </Pressable>

        {filteredPlaces.length > 0 ? (
          <Pressable
            onPress={() => fitPlacesInView(filteredPlaces)}
            accessibilityLabel="Fit all places"
            style={({ pressed }) => [
              styles.fabBtn,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.82 : 1,
              },
            ]}
          >
            <Compass size={19} strokeWidth={2} color={colors.icon} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => loadPlaces(true)}
          disabled={refreshing}
          accessibilityLabel="Refresh places"
          style={({ pressed }) => [
            styles.fabBtn,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              opacity: pressed ? 0.82 : 1,
            },
          ]}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={accentBg} />
          ) : (
            <RefreshCw size={17} strokeWidth={2.1} color={colors.icon} />
          )}
        </Pressable>
      </View>

      {/* Error Toast Card */}
      {error ? (
        <View
          style={[
            styles.errorBanner,
            {
              top: topOffset + 114,
              backgroundColor: colors.background,
              borderColor: colors.danger,
            },
          ]}
        >
          <Text style={[styles.errorText, { color: colors.danger }]}>
            {error}
          </Text>
          <Pressable
            onPress={() => loadPlaces(true)}
            style={[styles.retryChip, { backgroundColor: accentBg }]}
          >
            <Text style={[styles.retryChipText, { color: accentFg }]}>
              Retry
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Empty Filter Banner */}
      {!error && filteredPlaces.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              bottom: bottomOffset + 16,
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MapPin size={20} strokeWidth={1.8} color={colors.iconMuted} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No matching places
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Try clearing your search or switching category.
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setSearch("");
              setActiveCategory("All");
            }}
            style={[styles.resetChip, { backgroundColor: accentBg }]}
          >
            <Text style={[styles.resetChipText, { color: accentFg }]}>
              Reset
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Bottom Dock: Compact Summary Bar (Unselected) OR Animated Preview Card (Selected) */}
      {!error && filteredPlaces.length > 0 && !selectedPlace ? (
        <View style={[styles.bottomBarWrap, { bottom: bottomOffset }]}>
          <Pressable
            onPress={() => setListVisible(true)}
            style={({ pressed }) => [
              styles.summaryPill,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <View style={styles.summaryLeft}>
              <View
                style={[styles.summaryDot, { backgroundColor: accentBg }]}
              />
              <Text style={[styles.summaryText, { color: colors.text }]}>
                {filteredPlaces.length}{" "}
                {filteredPlaces.length === 1 ? "place" : "places"} on map
              </Text>
            </View>

            <View
              style={[
                styles.listChip,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <List size={14} strokeWidth={2.2} color={colors.text} />
              <Text style={[styles.listChipText, { color: colors.text }]}>
                List
              </Text>
            </View>
          </Pressable>
        </View>
      ) : null}

      {selectedPlace ? (
        <Animated.View
          style={[
            styles.previewWrap,
            {
              bottom: bottomOffset,
              opacity: cardAnim,
              transform: [{ translateY: cardTranslateY }],
            },
          ]}
        >
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Card Top Controls (Step through pins + close) */}
            <View style={styles.previewTopBar}>
              <View style={styles.previewTopLeft}>
                {selectedPlace.category?.name ? (
                  <View
                    style={[
                      styles.previewCatTag,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.previewCatText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {selectedPlace.category.name}
                    </Text>
                  </View>
                ) : null}

                {selectedDistanceLabel ? (
                  <Text
                    style={[
                      styles.previewDistance,
                      { color: colors.textMuted },
                    ]}
                  >
                    {selectedDistanceLabel} away
                  </Text>
                ) : null}
              </View>

              <View style={styles.previewNavRow}>
                {sortedPlaces.length > 1 ? (
                  <>
                    <Pressable
                      onPress={() => handleStepPlace(-1)}
                      hitSlop={8}
                      accessibilityLabel="Previous place"
                      style={[
                        styles.smallCircleBtn,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <ChevronLeft
                        size={15}
                        strokeWidth={2.3}
                        color={colors.text}
                      />
                    </Pressable>
                    <Text
                      style={[
                        styles.pinIndexText,
                        { color: colors.textMuted },
                      ]}
                    >
                      {selectedIndex + 1}/{sortedPlaces.length}
                    </Text>
                    <Pressable
                      onPress={() => handleStepPlace(1)}
                      hitSlop={8}
                      accessibilityLabel="Next place"
                      style={[
                        styles.smallCircleBtn,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <ChevronRight
                        size={15}
                        strokeWidth={2.3}
                        color={colors.text}
                      />
                    </Pressable>
                  </>
                ) : null}

                <Pressable
                  onPress={() => setSelectedPlace(null)}
                  hitSlop={8}
                  accessibilityLabel="Dismiss card"
                  style={[
                    styles.smallCircleBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <X size={14} strokeWidth={2.3} color={colors.iconMuted} />
                </Pressable>
              </View>
            </View>

            {/* Place Info Body */}
            <Pressable
              onPress={() => openPlace(selectedPlace)}
              style={styles.previewBody}
            >
              {selectedPlace.coverImage ? (
                <Image
                  source={{ uri: selectedPlace.coverImage }}
                  style={[
                    styles.previewImg,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                />
              ) : (
                <View
                  style={[
                    styles.previewImgFallback,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <MapPin
                    size={22}
                    strokeWidth={1.7}
                    color={colors.iconMuted}
                  />
                </View>
              )}

              <View style={styles.previewInfo}>
                <View style={styles.previewNameRow}>
                  <Text
                    numberOfLines={1}
                    style={[styles.previewName, { color: colors.text }]}
                  >
                    {selectedPlace.name}
                  </Text>
                  {selectedPlace.isVerified ? (
                    <BadgeCheck
                      size={15}
                      strokeWidth={2.2}
                      color={accentBg}
                    />
                  ) : null}
                </View>

                <Text
                  numberOfLines={1}
                  style={[styles.previewLoc, { color: colors.textMuted }]}
                >
                  {[selectedPlace.city, selectedPlace.state]
                    .filter(Boolean)
                    .join(", ") || selectedPlace.address}
                </Text>

                <View style={styles.previewMetaRow}>
                  <View
                    style={[
                      styles.ratingChip,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Star
                      size={11}
                      strokeWidth={2}
                      color={STAR_YELLOW}
                      fill={STAR_YELLOW}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[styles.ratingText, { color: colors.text }]}
                    >
                      {selectedPlace.averageRating &&
                      Number(selectedPlace.averageRating) > 0
                        ? Number(selectedPlace.averageRating).toFixed(1)
                        : "New"}
                    </Text>
                  </View>

                  <Text
                    style={[styles.reviewsText, { color: colors.textMuted }]}
                  >
                    {selectedPlace.totalReviews ?? 0}{" "}
                    {selectedPlace.totalReviews === 1 ? "review" : "reviews"}
                  </Text>
                </View>
              </View>
            </Pressable>

            {/* Primary Actions: Directions + View Details */}
            <View style={styles.previewActions}>
              <Pressable
                onPress={() => setDirectionsPlace(selectedPlace)}
                style={({ pressed }) => [
                  styles.directionsBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Navigation size={15} strokeWidth={2.2} color={colors.text} />
                <Text
                  style={[styles.directionsBtnText, { color: colors.text }]}
                >
                  Directions
                </Text>
              </Pressable>

              <Pressable
                onPress={() => openPlace(selectedPlace)}
                style={({ pressed }) => [
                  styles.detailsBtn,
                  {
                    backgroundColor: accentBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.detailsBtnText, { color: accentFg }]}>
                  View Details
                </Text>
                <ArrowUpRight size={16} strokeWidth={2.3} color={accentFg} />
              </Pressable>
            </View>
          </View>
        </Animated.View>
      ) : null}

      {/* Places List Bottom Sheet */}
      <Modal
        visible={listVisible}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setListVisible(false)}
      >
        <View style={styles.sheetRoot}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setListVisible(false)}
          />

          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: colors.borderStrong },
              ]}
            />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {activeCategory === "All" ? "Explore Places" : activeCategory}
                </Text>
                <Text style={[styles.sheetSub, { color: colors.textMuted }]}>
                  {sortedPlaces.length}{" "}
                  {sortedPlaces.length === 1 ? "spot found" : "spots found"}
                </Text>
              </View>

              <View style={styles.sheetHeaderRight}>
                {userCoords ? (
                  <View
                    style={[
                      styles.sortTrack,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => setListSort("nearest")}
                      style={[
                        styles.sortTab,
                        listSort === "nearest" && {
                          backgroundColor: accentBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sortTabText,
                          {
                            color:
                              listSort === "nearest"
                                ? accentFg
                                : colors.textSecondary,
                          },
                        ]}
                      >
                        Near
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setListSort("rating")}
                      style={[
                        styles.sortTab,
                        listSort === "rating" && { backgroundColor: accentBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sortTabText,
                          {
                            color:
                              listSort === "rating"
                                ? accentFg
                                : colors.textSecondary,
                          },
                        ]}
                      >
                        Top
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                <Pressable
                  onPress={() => setListVisible(false)}
                  hitSlop={8}
                  style={[
                    styles.sheetCloseBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <X size={17} strokeWidth={2.2} color={colors.text} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetList}
            >
              {sortedPlaces.map((place) => {
                const distLabel = userCoords
                  ? formatDistanceKm(
                      getDistanceKm(
                        userCoords.latitude,
                        userCoords.longitude,
                        Number(place.latitude),
                        Number(place.longitude),
                      ),
                    )
                  : null;
                const rating = Number(place.averageRating ?? 0);

                return (
                  <Pressable
                    key={place.id}
                    onPress={() => {
                      setListVisible(false);
                      focusPlace(place);
                    }}
                    style={({ pressed }) => [
                      styles.sheetItem,
                      {
                        backgroundColor: pressed
                          ? colors.surfacePressed
                          : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {place.coverImage ? (
                      <Image
                        source={{ uri: place.coverImage }}
                        style={[
                          styles.sheetThumb,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.sheetThumbFallback,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <MapPin
                          size={18}
                          strokeWidth={1.8}
                          color={colors.iconMuted}
                        />
                      </View>
                    )}

                    <View style={styles.sheetItemBody}>
                      <View style={styles.previewNameRow}>
                        <Text
                          numberOfLines={1}
                          style={[styles.sheetItemName, { color: colors.text }]}
                        >
                          {place.name}
                        </Text>
                        {place.isVerified ? (
                          <BadgeCheck
                            size={14}
                            strokeWidth={2.2}
                            color={accentBg}
                          />
                        ) : null}
                      </View>

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.sheetItemSub,
                          { color: colors.textMuted },
                        ]}
                      >
                        {[place.city, distLabel].filter(Boolean).join(" · ") ||
                          place.category?.name ||
                          "LocalLens Spot"}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.ratingChip,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Star
                        size={10}
                        strokeWidth={2}
                        color={STAR_YELLOW}
                        fill={STAR_YELLOW}
                      />
                      <Text
                        allowFontScaling={false}
                        style={[styles.ratingText, { color: colors.text }]}
                      >
                        {rating > 0 ? rating.toFixed(1) : "New"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Live Turn-by-Turn Directions Launched Straight From Map */}
      {directionsPlace ? (
        <DirectionsMap
          visible={Boolean(directionsPlace)}
          onClose={() => setDirectionsPlace(null)}
          destinationLat={Number(directionsPlace.latitude)}
          destinationLng={Number(directionsPlace.longitude)}
          destinationName={directionsPlace.name}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  topOverlay: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
    gap: 9,
  },
  searchPill: {
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    paddingLeft: 6,
    paddingRight: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    shadowColor: "#000000",
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 7,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 14.5,
    fontWeight: "500",
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  clearCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryRail: {
    gap: 7,
    paddingRight: 16,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  catChipText: {
    fontSize: 12.5,
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  userHalo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(29, 78, 216, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: BRAND_BLUE,
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
  },
  pinWrap: {
    alignItems: "center",
  },
  pinCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.24,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  pinCircleActive: {
    shadowOpacity: 0.34,
    shadowRadius: 10,
    elevation: 10,
  },
  pinStem: {
    width: 3,
    height: 6,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: -2,
  },
  fabStack: {
    position: "absolute",
    right: 12,
    zIndex: 18,
    gap: 10,
  },
  fabBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  errorBanner: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 6,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
  },
  retryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  retryChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyCard: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  emptyIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  emptySub: {
    marginTop: 2,
    fontSize: 12,
  },
  resetChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  resetChipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  bottomBarWrap: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
  },
  summaryPill: {
    height: 54,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: 18,
    paddingRight: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  summaryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  listChip: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  listChipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  previewWrap: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 22,
  },
  previewCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 13,
    gap: 11,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 11,
  },
  previewTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  previewTopLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  previewCatTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: "60%",
  },
  previewCatText: {
    fontSize: 11,
    fontWeight: "600",
  },
  previewDistance: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  previewNavRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  smallCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  pinIndexText: {
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  previewBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  previewImg: {
    width: 76,
    height: 76,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    resizeMode: "cover",
  },
  previewImgFallback: {
    width: 76,
    height: 76,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  previewInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  previewNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  previewName: {
    flexShrink: 1,
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  previewLoc: {
    fontSize: 12.5,
  },
  previewMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ratingText: {
    fontSize: 11.5,
    fontWeight: "700",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  reviewsText: {
    fontSize: 12,
    fontWeight: "500",
  },
  previewActions: {
    flexDirection: "row",
    gap: 9,
  },
  directionsBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  directionsBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  detailsBtn: {
    flex: 1.25,
    height: 44,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  detailsBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  sheetRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.48)",
  },
  sheet: {
    maxHeight: "76%",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 10,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  sheetSub: {
    marginTop: 2,
    fontSize: 12,
  },
  sheetHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sortTrack: {
    flexDirection: "row",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 2,
  },
  sortTab: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  sortTabText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetList: {
    gap: 9,
    paddingBottom: 16,
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 11,
  },
  sheetThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    resizeMode: "cover",
  },
  sheetThumbFallback: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetItemBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  sheetItemName: {
    flexShrink: 1,
    fontSize: 14.5,
    fontWeight: "700",
  },
  sheetItemSub: {
    fontSize: 12,
  },
});
