import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import {
  Camera,
  Map,
  Marker,
} from "@maplibre/maplibre-react-native";
import {
  ExternalLink,
  MapPin,
  Navigation,
  Search,
  Star,
  X,
} from "lucide-react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { placesApi } from "@/api/places.api";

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

const MAP_STYLE =
  "https://tiles.openfreemap.org/styles/liberty";

const DEFAULT_CENTER: [number, number] = [
  78.9629,
  20.5937,
];

const categoryColors: Record<string, string> = {
  cafe: "#f59e0b",
  restaurant: "#ef4444",
  hotel: "#8b5cf6",
  shopping: "#ec4899",
  park: "#22c55e",
  tourist: "#0ea5e9",
  entertainment: "#f97316",
};

export default function ExploreMap() {
  const insets = useSafeAreaInsets();

  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] =
    useState<Place | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] =
    useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] =
    useState("All");

  const loadPlaces = useCallback(async () => {
    try {
      setError("");

      const response = await placesApi.getAll({
        page: 1,
        limit: 100,
      });

      const data = response?.data;

      const validPlaces: Place[] =
        Array.isArray(data)
          ? data.filter((place: Place) => {
              const latitude = Number(
                place.latitude,
              );

              const longitude = Number(
                place.longitude,
              );

              return (
                Number.isFinite(latitude) &&
                Number.isFinite(longitude) &&
                latitude >= -90 &&
                latitude <= 90 &&
                longitude >= -180 &&
                longitude <= 180
              );
            })
          : [];

      setPlaces(validPlaces);
    } catch (err: any) {
      console.log(
        "Explore map places error:",
        err?.response?.data ||
          err?.message ||
          err,
      );

      setError(
        err?.response?.data?.message ||
          "Unable to load places. Please try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPlaces();
  };

  const categories = useMemo(() => {
    const unique = new Set<string>();

    places.forEach((place) => {
      if (place.category?.name) {
        unique.add(place.category.name);
      }
    });

    return [
      "All",
      ...Array.from(unique),
    ];
  }, [places]);

  const filteredPlaces = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return places.filter((place) => {
      const matchesSearch =
        !query ||
        place.name
          ?.toLowerCase()
          .includes(query) ||
        place.city
          ?.toLowerCase()
          .includes(query) ||
        place.state
          ?.toLowerCase()
          .includes(query) ||
        place.category?.name
          ?.toLowerCase()
          .includes(query);

      const matchesCategory =
        activeCategory === "All" ||
        place.category?.name
          ?.toLowerCase() ===
          activeCategory.toLowerCase();

      return (
        matchesSearch &&
        matchesCategory
      );
    });
  }, [
    places,
    search,
    activeCategory,
  ]);

  const mapCenter =
    useMemo<[number, number]>(() => {
      if (!filteredPlaces.length) {
        return DEFAULT_CENTER;
      }

      const first =
        filteredPlaces[0];

      return [
        Number(first.longitude),
        Number(first.latitude),
      ];
    }, [filteredPlaces]);

  const getCategoryColor = (
    place: Place,
  ) => {
    const category =
      place.category?.slug?.toLowerCase() ||
      "";

    return (
      categoryColors[category] ||
      "#2563eb"
    );
  };

  const openPlace = (
    place: Place,
  ) => {
    setSelectedPlace(null);

    router.push(
      `/places/${place.slug}`,
    );
  };

  if (loading) {
    return (
      <SafeAreaView
        style={styles.safeArea}
        edges={["top", "bottom"]}
      >
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#ffffff"
        />

        <View
          style={
            styles.loadingContainer
          }
        >
          <ActivityIndicator
            size="large"
            color="#2563eb"
          />

          <Text
            style={styles.loadingText}
          >
            Loading map...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom"]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#ffffff"
      />

      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text
              style={styles.headerTitle}
            >
              Explore Map
            </Text>

            <Text
              style={
                styles.headerSubtitle
              }
            >
              Discover places around you
            </Text>
          </View>

          <View
            style={styles.headerCount}
          >
            <Text
              style={
                styles.headerCountNumber
              }
            >
              {filteredPlaces.length}
            </Text>

            <Text
              style={
                styles.headerCountLabel
              }
            >
              places
            </Text>
          </View>
        </View>

        <View style={styles.mapWrapper}>
          <Map
            style={styles.map}
            mapStyle={MAP_STYLE}
          >
            <Camera
              initialViewState={{
                center: mapCenter,
                zoom:
                  filteredPlaces.length
                    ? 5
                    : 4,
              }}
            />

            {filteredPlaces.map(
              (place) => (
                <Marker
                  key={place.id}
                  id={`place-${place.id}`}
                  lngLat={[
                    Number(
                      place.longitude,
                    ),
                    Number(
                      place.latitude,
                    ),
                  ]}
                  onPress={() =>
                    setSelectedPlace(
                      place,
                    )
                  }
                >
                  <View
                    style={[
                      styles.placeMarker,
                      {
                        backgroundColor:
                          getCategoryColor(
                            place,
                          ),
                      },
                    ]}
                  >
                    <MapPin
                      size={18}
                      color="#ffffff"
                      strokeWidth={2.5}
                    />
                  </View>
                </Marker>
              ),
            )}
          </Map>

          <View
            style={styles.searchPanel}
          >
            <View
              style={
                styles.searchContainer
              }
            >
              <Search
                size={20}
                color="#71717a"
                strokeWidth={2}
              />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search places..."
                placeholderTextColor="#a1a1aa"
                style={
                  styles.searchInput
                }
                returnKeyType="search"
              />

              {search.length > 0 && (
                <Pressable
                  onPress={() =>
                    setSearch("")
                  }
                  hitSlop={10}
                >
                  <X
                    size={18}
                    color="#71717a"
                  />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={
                false
              }
              contentContainerStyle={
                styles.categoryContent
              }
            >
              {categories.map(
                (category) => {
                  const active =
                    activeCategory ===
                    category;

                  return (
                    <Pressable
                      key={category}
                      onPress={() =>
                        setActiveCategory(
                          category,
                        )
                      }
                      style={[
                        styles.categoryButton,
                        active &&
                          styles.categoryButtonActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          active &&
                            styles.categoryTextActive,
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                },
              )}
            </ScrollView>
          </View>

          <View
            style={[
              styles.mapControls,
              {
                top:
                  145 +
                  Math.max(
                    insets.top * 0,
                    0,
                  ),
              },
            ]}
          >
            <View
              style={styles.placeCount}
            >
              <View
                style={
                  styles.placeCountIcon
                }
              >
                <MapPin
                  size={15}
                  color="#2563eb"
                  strokeWidth={2.2}
                />
              </View>

              <View>
                <Text
                  style={
                    styles.placeCountNumber
                  }
                >
                  {filteredPlaces.length}
                </Text>

                <Text
                  style={
                    styles.placeCountLabel
                  }
                >
                  places found
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleRefresh}
              style={
                styles.locationButton
              }
            >
              {refreshing ? (
                <ActivityIndicator
                  size="small"
                  color="#18181b"
                />
              ) : (
                <Navigation
                  size={21}
                  color="#18181b"
                  strokeWidth={2.2}
                />
              )}
            </Pressable>
          </View>
        </View>

        {error && (
          <View
            style={styles.errorContainer}
          >
            <Text
              style={styles.errorText}
            >
              {error}
            </Text>

            <Pressable
              onPress={loadPlaces}
              style={styles.retryButton}
            >
              <Text
                style={styles.retryText}
              >
                Try Again
              </Text>
            </Pressable>
          </View>
        )}

        {filteredPlaces.length === 0 &&
          !error && (
            <View
              style={styles.emptyContainer}
            >
              <View
                style={styles.emptyIcon}
              >
                <MapPin
                  size={26}
                  color="#71717a"
                  strokeWidth={1.7}
                />
              </View>

              <Text
                style={styles.emptyTitle}
              >
                No places found
              </Text>

              <Text
                style={styles.emptyText}
              >
                Try another search or
                category.
              </Text>
            </View>
          )}

        {selectedPlace && (
          <View
            style={styles.placeCard}
          >
            <View
              style={
                styles.placeCardContent
              }
            >
              {selectedPlace.coverImage ? (
                <Image
                  source={{
                    uri: selectedPlace.coverImage,
                  }}
                  style={
                    styles.placeImage
                  }
                />
              ) : (
                <View
                  style={
                    styles.placeImagePlaceholder
                  }
                >
                  <MapPin
                    size={26}
                    color="#71717a"
                    strokeWidth={1.7}
                  />
                </View>
              )}

              <View
                style={styles.placeInfo}
              >
                <View
                  style={
                    styles.placeTitleRow
                  }
                >
                  <Text
                    style={
                      styles.placeName
                    }
                    numberOfLines={1}
                  >
                    {selectedPlace.name}
                  </Text>

                  <Pressable
                    onPress={() =>
                      setSelectedPlace(
                        null,
                      )
                    }
                    hitSlop={10}
                  >
                    <X
                      size={18}
                      color="#71717a"
                    />
                  </Pressable>
                </View>

                {!!selectedPlace.city && (
                  <Text
                    style={
                      styles.placeCity
                    }
                    numberOfLines={1}
                  >
                    {selectedPlace.city}
                    {selectedPlace.state
                      ? `, ${selectedPlace.state}`
                      : ""}
                  </Text>
                )}

                <View
                  style={styles.placeMeta}
                >
                  {typeof selectedPlace.averageRating ===
                    "number" && (
                    <View
                      style={
                        styles.rating
                      }
                    >
                      <Star
                        size={14}
                        color="#f59e0b"
                        fill="#f59e0b"
                      />

                      <Text
                        style={
                          styles.ratingText
                        }
                      >
                        {selectedPlace.averageRating.toFixed(
                          1,
                        )}
                      </Text>
                    </View>
                  )}

                  {!!selectedPlace.category
                    ?.name && (
                    <Text
                      style={
                        styles.categoryLabel
                      }
                      numberOfLines={1}
                    >
                      {
                        selectedPlace
                          .category.name
                      }
                    </Text>
                  )}
                </View>
              </View>
            </View>

            <Pressable
              onPress={() =>
                openPlace(
                  selectedPlace,
                )
              }
              style={
                styles.viewButton
              }
            >
              <Text
                style={
                  styles.viewButtonText
                }
              >
                View Details
              </Text>

              <ExternalLink
                size={16}
                color="#ffffff"
                strokeWidth={2}
              />
            </Pressable>
          </View>
        )}

        <ScrollView
          style={styles.hiddenRefresh}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#71717a",
  },

  header: {
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f5",
  },

  headerText: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#18181b",
    letterSpacing: -0.4,
  },

  headerSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#71717a",
  },

  headerCount: {
    minWidth: 54,
    alignItems: "flex-end",
  },

  headerCountNumber: {
    fontSize: 18,
    fontWeight: "800",
    color: "#2563eb",
  },

  headerCountLabel: {
    marginTop: 1,
    fontSize: 10,
    color: "#71717a",
  },

  mapWrapper: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },

  map: {
    flex: 1,
  },

  searchPanel: {
    position: "absolute",
    top: 14,
    left: 12,
    right: 12,
  },

  searchContainer: {
    height: 52,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    shadowColor: "#000000",
    shadowOpacity: 0.13,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 6,
  },

  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    fontWeight: "500",
    color: "#18181b",
    paddingVertical: 0,
  },

  categoryContent: {
    paddingTop: 10,
    paddingRight: 20,
    gap: 8,
  },

  categoryButton: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 7,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    elevation: 3,
  },

  categoryButtonActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },

  categoryText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#52525b",
  },

  categoryTextActive: {
    color: "#ffffff",
  },

  mapControls: {
    position: "absolute",
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  placeCount: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.1,
    shadowRadius: 9,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 4,
  },

  placeCountIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
  },

  placeCountNumber: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "800",
    color: "#18181b",
  },

  placeCountLabel: {
    marginLeft: 8,
    marginTop: 1,
    fontSize: 10,
    color: "#71717a",
  },

  locationButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 5,
  },

  placeMarker: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#ffffff",
    shadowColor: "#000000",
    shadowOpacity: 0.22,
    shadowRadius: 7,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 6,
  },

  placeCard: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    padding: 12,
    borderRadius: 21,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 9,
  },

  placeCardContent: {
    flexDirection: "row",
  },

  placeImage: {
    width: 82,
    height: 82,
    borderRadius: 15,
    backgroundColor: "#f4f4f5",
  },

  placeImagePlaceholder: {
    width: 82,
    height: 82,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  placeInfo: {
    flex: 1,
    marginLeft: 11,
    minWidth: 0,
  },

  placeTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  placeName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: "#18181b",
  },

  placeCity: {
    marginTop: 4,
    fontSize: 13,
    color: "#71717a",
  },

  placeMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginTop: 9,
  },

  rating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  ratingText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#3f3f46",
  },

  categoryLabel: {
    flex: 1,
    fontSize: 12,
    color: "#71717a",
  },

  viewButton: {
    height: 43,
    marginTop: 11,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
    backgroundColor: "#2563eb",
  },

  viewButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#ffffff",
  },

  errorContainer: {
    position: "absolute",
    left: 20,
    right: 20,
    top: 150,
    padding: 16,
    borderRadius: 17,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#fecaca",
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 6,
  },

  errorText: {
    fontSize: 13,
    textAlign: "center",
    color: "#b91c1c",
  },

  retryButton: {
    marginTop: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: "#2563eb",
  },

  retryText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
  },

  emptyContainer: {
    position: "absolute",
    left: 30,
    right: 30,
    top: "45%",
    alignItems: "center",
    padding: 22,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 6,
  },

  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  emptyTitle: {
    marginTop: 12,
    fontSize: 17,
    fontWeight: "800",
    color: "#18181b",
  },

  emptyText: {
    marginTop: 5,
    fontSize: 13,
    textAlign: "center",
    color: "#71717a",
  },

  hiddenRefresh: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
});