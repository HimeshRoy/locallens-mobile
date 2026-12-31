import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LocateFixed,
  MapPin,
  Pencil,
  Search,
  Save,
  Trash2,
  X,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Camera,
  Map,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { useQuery } from "@tanstack/react-query";

import Navbar from "../../../components/Navbar";
import { placesApi } from "../../../api/places.api";
import { locationApi } from "../../../api/location.api";
import { useUpdatePlace } from "../../../hooks/useUpdatePlace";
import api from "../../../api/axios";
import { SafeAreaView } from "react-native-safe-area-context";

interface LocationData {
  displayName: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

const PRICE_RANGES = ["BUDGET", "MODERATE", "EXPENSIVE", "LUXURY"] as const;

type PriceRange = (typeof PRICE_RANGES)[number];

const PRICE_LABELS: Record<PriceRange, string> = {
  BUDGET: "Budget",
  MODERATE: "Moderate",
  EXPENSIVE: "Expensive",
  LUXURY: "Luxury",
};

interface CarouselImage {
  id: string;
  uri: string;
  type: "existing" | "new";
}

interface PhotoCarouselProps {
  images: CarouselImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onRemove?: (index: number) => void;
}

function PhotoCarousel({
  images,
  index,
  onIndexChange,
  onRemove,
}: PhotoCarouselProps) {
  if (!images.length) {
    return (
      <View style={styles.emptyPhotos}>
        <ImagePlus size={34} color="#a1a1aa" strokeWidth={1.5} />
        <Text style={styles.emptyPhotosText}>No photos available</Text>
      </View>
    );
  }

  const safeIndex = Math.min(index, images.length - 1);
  const image = images[safeIndex];

  const previous = () => {
    onIndexChange(safeIndex === 0 ? images.length - 1 : safeIndex - 1);
  };

  const next = () => {
    onIndexChange(safeIndex === images.length - 1 ? 0 : safeIndex + 1);
  };

  return (
    <View style={styles.carouselContainer}>
      <View style={styles.carousel}>
        <Image
          source={{ uri: image.uri }}
          style={styles.carouselImage}
          resizeMode="cover"
        />

        <View style={styles.carouselCounter}>
          <Text style={styles.carouselCounterText}>
            {safeIndex + 1} / {images.length}
          </Text>
        </View>

        {image.type === "new" && (
          <View style={styles.newPhotoBadge}>
            <Text style={styles.newPhotoBadgeText}>New</Text>
          </View>
        )}

        {images.length > 1 && (
          <>
            <Pressable
              style={[styles.carouselArrow, styles.carouselLeft]}
              onPress={previous}
              hitSlop={6}
            >
              <ChevronLeft size={23} color="#18181b" strokeWidth={2.2} />
            </Pressable>

            <Pressable
              style={[styles.carouselArrow, styles.carouselRight]}
              onPress={next}
              hitSlop={6}
            >
              <ChevronRight size={23} color="#18181b" strokeWidth={2.2} />
            </Pressable>
          </>
        )}

        {onRemove && (
          <Pressable
            style={styles.removePhotoButton}
            onPress={() => onRemove(safeIndex)}
            hitSlop={6}
          >
            <Trash2 size={18} color="#ffffff" strokeWidth={2} />
          </Pressable>
        )}
      </View>

      {images.length > 1 && (
        <View style={styles.carouselDots}>
          {images.map((item, dotIndex) => (
            <Pressable
              key={item.id}
              onPress={() => onIndexChange(dotIndex)}
              hitSlop={8}
              style={[
                styles.carouselDot,
                dotIndex === safeIndex && styles.carouselDotActive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export default function EditPlaceScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const [step, setStep] = useState(1);
  const [place, setPlace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [placeName, setPlaceName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priceRange, setPriceRange] = useState<PriceRange>("MODERATE");

  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(
    null,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);
  const [searching, setSearching] = useState(false);

  const [locationLoading, setLocationLoading] = useState(false);

  const [showMapPicker, setShowMapPicker] = useState(false);

  const [editingManually, setEditingManually] = useState(false);

  const [mapLocation, setMapLocation] = useState({
    latitude: 20.5937,
    longitude: 78.9629,
  });

  const mapCameraRef = useRef<CameraRef>(null);

  const [latitudeInput, setLatitudeInput] = useState("20.5937");
  const [longitudeInput, setLongitudeInput] = useState("78.9629");

  const [newImages, setNewImages] = useState<
    {
      uri: string;
      name: string;
      type: string;
    }[]
  >([]);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [uploadingImages, setUploadingImages] = useState(false);

  const MAX_IMAGES = 10;
  const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

  const updatePlace = useUpdatePlace();

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await api.get("/categories");
      return response.data;
    },
  });

  const categories = categoriesData?.data ?? [];

  const loadPlace = async () => {
    if (!id) {
      return;
    }

    try {
      setLoading(true);

      const response = await placesApi.getById(id);
      const data = response.data;

      setPlace(data);

      setPlaceName(data.name ?? "");
      setDescription(data.description ?? "");

      setCategoryId(data.category?.id ?? data.categoryId ?? "");

      setPriceRange(data.priceRange ?? "MODERATE");

      if (data.latitude !== undefined && data.longitude !== undefined) {
        const latitude = Number(data.latitude);
        const longitude = Number(data.longitude);

        const location: LocationData = {
          displayName:
            data.address ??
            [data.city, data.state, data.country].filter(Boolean).join(", "),
          city: data.city ?? "",
          state: data.state ?? "",
          country: data.country ?? "",
          latitude,
          longitude,
        };

        setSelectedLocation(location);

        setMapLocation({
          latitude,
          longitude,
        });
      }
    } catch (error: any) {
      console.log("Load Place Error:", error.response?.data ?? error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlace();
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const query = searchQuery.trim();

      if (query.length < 2) {
        setSearchResults([]);
        return;
      }

      try {
        setSearching(true);

        const response = await locationApi.search(query);

        setSearchResults(response.data ?? []);
      } catch (error: any) {
        console.log(
          "Location Search Error:",
          error.response?.data ?? error.message,
        );

        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleCurrentLocation = async () => {
    try {
      setLocationLoading(true);

      const Location = await import("expo-location");

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Location Permission",
          "Please allow location access to use your current location.",
        );
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.LocationAccuracy.Balanced,
      });

      const latitude = current.coords.latitude;

      const longitude = current.coords.longitude;

      const response = await locationApi.reverse(latitude, longitude);

      const data = response.data;

      const location: LocationData = {
        displayName: [data.city, data.state, data.country]
          .filter(Boolean)
          .join(", "),
        city: data.city ?? "",
        state: data.state ?? "",
        country: data.country ?? "",
        latitude,
        longitude,
      };

      setSelectedLocation(location);

      setMapLocation({
        latitude,
        longitude,
      });

      setSearchQuery("");
      setSearchResults([]);
      setEditingManually(false);
    } catch (error: any) {
      console.log(
        "Current Location Error:",
        error.response?.data ?? error.message,
      );

      Alert.alert("Location Error", "Unable to get your current location.");
    } finally {
      setLocationLoading(false);
    }
  };

  const handleSearchSelect = (location: LocationData) => {
    setSelectedLocation(location);

    setMapLocation({
      latitude: location.latitude,
      longitude: location.longitude,
    });

    setSearchQuery("");
    setSearchResults([]);
    setEditingManually(false);
  };

  const handleMapPress = async (event: any) => {
    const [longitude, latitude] = event.nativeEvent.lngLat;

    setMapLocation({
      latitude,
      longitude,
    });

    setLatitudeInput(latitude.toFixed(6));
    setLongitudeInput(longitude.toFixed(6));

    try {
      setLocationLoading(true);

      const response = await locationApi.reverse(latitude, longitude);
      const data = response.data;

      setSelectedLocation({
        displayName: [data.city, data.state, data.country]
          .filter(Boolean)
          .join(", "),
        city: data.city ?? "",
        state: data.state ?? "",
        country: data.country ?? "",
        latitude,
        longitude,
      });
    } catch (error: any) {
      console.log("Map Reverse Error:", error.response?.data ?? error.message);

      Alert.alert("Location Error", "Unable to identify this location.");
    } finally {
      setLocationLoading(false);
    }
  };

  const handleCoordinateChange = (
    type: "latitude" | "longitude",
    value: string,
  ) => {
    const cleaned = value.replace(/[^0-9.-]/g, "");

    if (type === "latitude") {
      setLatitudeInput(cleaned);
    } else {
      setLongitudeInput(cleaned);
    }

    const latitude =
      type === "latitude" ? Number(cleaned) : Number(latitudeInput);

    const longitude =
      type === "longitude" ? Number(cleaned) : Number(longitudeInput);

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      setMapLocation({
        latitude,
        longitude,
      });
    }
  };

  const openMapPicker = () => {
    const location = selectedLocation
      ? {
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
        }
      : mapLocation;

    setMapLocation(location);
    setLatitudeInput(location.latitude.toFixed(6));
    setLongitudeInput(location.longitude.toFixed(6));
    setShowMapPicker(true);

    setTimeout(() => {
      mapCameraRef.current?.flyTo({
        center: [location.longitude, location.latitude],
        zoom: 15,
        duration: 700,
      });
    }, 150);
  };

  const canContinueStep1 =
    placeName.trim().length >= 3 &&
    categoryId.length > 0 &&
    description.trim().length >= 20;

  const canContinueStep2 = selectedLocation !== null;

  const handleAddPhotos = async () => {
    const totalImages = currentImages.length + newImages.length;

    if (totalImages >= MAX_IMAGES) {
      Alert.alert(
        "Photo Limit Reached",
        `You can have a maximum of ${MAX_IMAGES} photos.`,
      );
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission Required",
        "Please allow photo library access to add photos.",
      );
      return;
    }

    const remainingSlots = MAX_IMAGES - totalImages;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
      quality: 0.9,
    });

    if (result.canceled || result.assets.length === 0) {
      return;
    }

    const validImages: {
      uri: string;
      name: string;
      type: string;
    }[] = [];

    for (const asset of result.assets) {
      if (!asset.uri) {
        continue;
      }

      if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE) {
        Alert.alert(
          "Image Too Large",
          `${asset.fileName ?? "One selected image"} is larger than 5 MB and was not added.`,
        );
        continue;
      }

      const extension =
        asset.fileName?.split(".").pop()?.toLowerCase() ?? "jpg";

      validImages.push({
        uri: asset.uri,
        name:
          asset.fileName ??
          `place-${Date.now()}-${validImages.length}.${extension}`,
        type: asset.mimeType ?? "image/jpeg",
      });
    }

    if (!validImages.length) {
      return;
    }

    setNewImages((previous) => [...previous, ...validImages]);
    setPhotoIndex(currentImages.length);
  };

  const handleRemovePhoto = (index: number) => {
    const image = combinedImages[index];

    if (!image) {
      return;
    }

    if (image.type === "new") {
      const newImageIndex = newImages.findIndex(
        (item) => item.uri === image.uri,
      );

      if (newImageIndex !== -1) {
        setNewImages((previous) =>
          previous.filter((_, itemIndex) => itemIndex !== newImageIndex),
        );
      }

      setPhotoIndex((previous) =>
        Math.max(0, Math.min(previous, combinedImages.length - 2)),
      );
      return;
    }

    Alert.alert(
      "Existing Photo",
      "This photo is already stored on the server. The current backend does not provide an individual photo-delete endpoint, so it cannot be removed from this screen yet.",
    );
  };

  const handleSave = async () => {
    if (!place || !selectedLocation) {
      return;
    }

    if (!canContinueStep1) {
      Alert.alert(
        "Incomplete Information",
        "Please complete the basic information before saving.",
      );
      setStep(1);
      return;
    }

    try {
      setSaving(true);

      await updatePlace.mutateAsync({
        placeId: place.id,
        payload: {
          name: placeName.trim(),
          description: description.trim(),
          categoryId,
          address: selectedLocation.displayName,
          city: selectedLocation.city,
          state: selectedLocation.state,
          country: selectedLocation.country,
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          priceRange,
        },
      });

      if (newImages.length > 0) {
        setUploadingImages(true);

        const formData = new FormData();

        newImages.forEach((image) => {
          formData.append("images", {
            uri: image.uri,
            name: image.name,
            type: image.type,
          } as any);
        });

        await api.post(`/places/${place.id}/images`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        setUploadingImages(false);
      }

      Alert.alert(
        "Place Updated",
        "Your place has been updated successfully.",
        [
          {
            text: "OK",
            onPress: () => {
              router.replace(`/places/${place.slug}` as any);
            },
          },
        ],
      );
    } catch (error: any) {
      setUploadingImages(false);

      console.log("Update Place Error:", error.response?.data ?? error.message);

      Alert.alert(
        "Update Failed",
        error.response?.data?.message ?? "Failed to update the place.",
      );
    } finally {
      setSaving(false);
      setUploadingImages(false);
    }
  };

  const handleDelete = () => {
    if (!place) {
      return;
    }

    Alert.alert(
      "Delete Place",
      `Are you sure you want to delete "${place.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await placesApi.remove(place.id);

              Alert.alert(
                "Place Deleted",
                "The place has been deleted successfully.",
                [
                  {
                    text: "OK",
                    onPress: () => {
                      router.replace("/(tabs)/profile" as any);
                    },
                  },
                ],
              );
            } catch (error: any) {
              console.log(
                "Delete Place Error:",
                error.response?.data ?? error.message,
              );

              Alert.alert(
                "Delete Failed",
                error.response?.data?.message ?? "Unable to delete this place.",
              );
            }
          },
        },
      ],
    );
  };

  const currentImages = place?.images ?? [];

  const combinedImages: CarouselImage[] = useMemo(
    () => [
      ...currentImages
        .map((image: any) => ({
          id: String(image.id),
          uri: image.imageUrl ?? image.url ?? image.src,
          type: "existing" as const,
        }))
        .filter((image: CarouselImage) => Boolean(image.uri)),
      ...newImages.map((image, index) => ({
        id: `new-${index}-${image.uri}`,
        uri: image.uri,
        type: "new" as const,
      })),
    ],
    [currentImages, newImages],
  );

  useEffect(() => {
    if (photoIndex >= combinedImages.length) {
      setPhotoIndex(Math.max(0, combinedImages.length - 1));
    }
  }, [combinedImages.length, photoIndex]);

  const selectedCategory = categories.find(
    (category: any) => category.id === categoryId,
  );

  if (loading) {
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

  if (!place) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.center}>
          <MapPin size={38} color="#a1a1aa" strokeWidth={1.5} />

          <Text style={styles.errorTitle}>Place not found</Text>

          <Pressable style={styles.primaryButton} onPress={() => router.back()}>
            <Text style={styles.primaryButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <View style={styles.pageHeader}>
            <Pressable style={styles.backButton} onPress={() => router.back()}>
              <ChevronLeft size={21} color="#18181b" />
            </Pressable>

            <View style={styles.pageHeaderText}>
              <Text style={styles.title}>Edit Place</Text>

              <Text style={styles.subtitle} numberOfLines={2}>
                Update information about {place.name}
              </Text>
            </View>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressStep}>Step {step} of 4</Text>

              <Text style={styles.progressPercent}>
                {Math.round((step / 4) * 100)}%
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${(step / 4) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.formCard}>
            {step === 1 && (
              <View>
                <Text style={styles.stepTitle}>Basic Information</Text>

                <Text style={styles.stepDescription}>
                  Update the basic information about this place.
                </Text>

                <View style={styles.field}>
                  <Text style={styles.label}>Place Name</Text>

                  <TextInput
                    value={placeName}
                    onChangeText={setPlaceName}
                    placeholder="Enter place name"
                    placeholderTextColor="#a1a1aa"
                    maxLength={100}
                    style={styles.input}
                  />

                  <View style={styles.helperRow}>
                    <Text
                      style={[
                        styles.helperText,
                        placeName.trim().length >= 3 && styles.successText,
                      ]}
                    >
                      {placeName.trim().length >= 3
                        ? "Looks good"
                        : "Minimum 3 characters"}
                    </Text>

                    <Text style={styles.counter}>{placeName.length}/100</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Category</Text>

                  {categoriesLoading ? (
                    <View style={styles.loadingRow}>
                      <ActivityIndicator size="small" color="#2563eb" />

                      <Text style={styles.loadingRowText}>
                        Loading categories...
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.categoryGrid}>
                      {categories.map((category: any) => {
                        const selected = category.id === categoryId;

                        return (
                          <Pressable
                            key={category.id}
                            style={[
                              styles.categoryButton,
                              selected && styles.categorySelected,
                            ]}
                            onPress={() => setCategoryId(category.id)}
                          >
                            {selected && (
                              <View style={styles.checkCircle}>
                                <Check
                                  size={12}
                                  color="#ffffff"
                                  strokeWidth={3}
                                />
                              </View>
                            )}

                            <Text
                              style={[
                                styles.categoryText,
                                selected && styles.categoryTextSelected,
                              ]}
                            >
                              {category.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Description</Text>

                  <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Tell people what makes this place special..."
                    placeholderTextColor="#a1a1aa"
                    multiline
                    maxLength={500}
                    textAlignVertical="top"
                    style={[styles.input, styles.textarea]}
                  />

                  <View style={styles.helperRow}>
                    <Text
                      style={[
                        styles.helperText,
                        description.trim().length >= 20 && styles.successText,
                      ]}
                    >
                      {description.trim().length >= 20
                        ? "Good description"
                        : "Minimum 20 characters"}
                    </Text>

                    <Text style={styles.counter}>{description.length}/500</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Price Range</Text>

                  <View style={styles.priceGrid}>
                    {PRICE_RANGES.map((price) => {
                      const selected = priceRange === price;

                      return (
                        <Pressable
                          key={price}
                          style={[
                            styles.priceButton,
                            selected && styles.priceSelected,
                          ]}
                          onPress={() => setPriceRange(price)}
                        >
                          <Text
                            style={[
                              styles.priceText,
                              selected && styles.priceTextSelected,
                            ]}
                          >
                            {PRICE_LABELS[price]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.navigationRow}>
                  <View />

                  <Pressable
                    disabled={!canContinueStep1}
                    style={[
                      styles.nextButton,
                      !canContinueStep1 && styles.disabledButton,
                    ]}
                    onPress={() => setStep(2)}
                  >
                    <Text style={styles.nextText}>Next</Text>

                    <ChevronRight size={18} color="#ffffff" />
                  </Pressable>
                </View>
              </View>
            )}

            {step === 2 && (
              <View>
                <Text style={styles.stepTitle}>Location</Text>

                <Text style={styles.stepDescription}>
                  Tell us where this place is located.
                </Text>

                <View style={styles.locationButtons}>
                  <Pressable
                    style={styles.currentLocationButton}
                    onPress={handleCurrentLocation}
                    disabled={locationLoading}
                  >
                    {locationLoading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <LocateFixed
                        size={19}
                        color="#ffffff"
                        strokeWidth={1.8}
                      />
                    )}

                    <Text style={styles.currentLocationText}>
                      {locationLoading ? "Detecting..." : "Current Location"}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.pickMapButton}
                    onPress={openMapPicker}
                  >
                    <MapPin size={19} color="#3f3f46" strokeWidth={1.8} />

                    <Text style={styles.pickMapText}>Pick on Map</Text>
                  </Pressable>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Search Address</Text>

                  <View style={styles.searchBox}>
                    <Search size={18} color="#71717a" />

                    <TextInput
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Search city, area or address..."
                      placeholderTextColor="#a1a1aa"
                      style={styles.searchInput}
                    />

                    {searching && (
                      <ActivityIndicator size="small" color="#2563eb" />
                    )}
                  </View>

                  {searchResults.length > 0 && (
                    <View style={styles.searchResults}>
                      {searchResults.map((location, index) => (
                        <Pressable
                          key={`${location.latitude}-${location.longitude}-${index}`}
                          style={styles.searchResult}
                          onPress={() => handleSearchSelect(location)}
                        >
                          <MapPin size={17} color="#2563eb" />

                          <View style={styles.searchResultContent}>
                            <Text
                              style={styles.searchResultTitle}
                              numberOfLines={2}
                            >
                              {location.displayName}
                            </Text>

                            <Text
                              style={styles.searchResultDetails}
                              numberOfLines={1}
                            >
                              {location.city}
                              {location.state ? `, ${location.state}` : ""}
                              {location.country ? `, ${location.country}` : ""}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>

                {selectedLocation && !editingManually && (
                  <View style={styles.selectedLocationCard}>
                    <View style={styles.selectedLocationHeader}>
                      <View style={styles.flex}>
                        <Text style={styles.selectedLabel}>
                          Selected Location
                        </Text>

                        <Text style={styles.selectedTitle} numberOfLines={3}>
                          {selectedLocation.displayName}
                        </Text>
                      </View>

                      <Pressable
                        style={styles.editButton}
                        onPress={() => setEditingManually(true)}
                      >
                        <Pencil size={13} color="#2563eb" />

                        <Text style={styles.editButtonText}>Edit Manually</Text>
                      </Pressable>
                    </View>

                    <Text style={styles.selectedAddress}>
                      {selectedLocation.city}
                      {selectedLocation.state
                        ? `, ${selectedLocation.state}`
                        : ""}
                      {selectedLocation.country
                        ? `, ${selectedLocation.country}`
                        : ""}
                    </Text>

                    <Text style={styles.coordinates}>
                      {selectedLocation.latitude.toFixed(6)},{" "}
                      {selectedLocation.longitude.toFixed(6)}
                    </Text>
                  </View>
                )}

                {selectedLocation && editingManually && (
                  <View style={styles.manualCard}>
                    <View style={styles.manualHeader}>
                      <Text style={styles.manualTitle}>Edit Manually</Text>

                      <Pressable onPress={() => setEditingManually(false)}>
                        <X size={20} color="#71717a" />
                      </Pressable>
                    </View>

                    <Text style={styles.manualLabel}>Address</Text>

                    <TextInput
                      value={selectedLocation.displayName}
                      onChangeText={(value) =>
                        setSelectedLocation({
                          ...selectedLocation,
                          displayName: value,
                        })
                      }
                      style={styles.manualInput}
                    />

                    <Text style={styles.manualLabel}>City</Text>

                    <TextInput
                      value={selectedLocation.city}
                      onChangeText={(value) =>
                        setSelectedLocation({
                          ...selectedLocation,
                          city: value,
                        })
                      }
                      style={styles.manualInput}
                    />

                    <Text style={styles.manualLabel}>State</Text>

                    <TextInput
                      value={selectedLocation.state}
                      onChangeText={(value) =>
                        setSelectedLocation({
                          ...selectedLocation,
                          state: value,
                        })
                      }
                      style={styles.manualInput}
                    />

                    <Text style={styles.manualLabel}>Country</Text>

                    <TextInput
                      value={selectedLocation.country}
                      onChangeText={(value) =>
                        setSelectedLocation({
                          ...selectedLocation,
                          country: value,
                        })
                      }
                      style={styles.manualInput}
                    />

                    <Pressable
                      style={styles.saveManualButton}
                      onPress={() => setEditingManually(false)}
                    >
                      <Check size={17} color="#ffffff" />

                      <Text style={styles.saveManualText}>Save Address</Text>
                    </Pressable>
                  </View>
                )}

                <View style={styles.navigationRow}>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => setStep(1)}
                  >
                    <ChevronLeft size={18} color="#18181b" />

                    <Text style={styles.secondaryButtonText}>Back</Text>
                  </Pressable>

                  <Pressable
                    disabled={!canContinueStep2}
                    style={[
                      styles.nextButton,
                      !canContinueStep2 && styles.disabledButton,
                    ]}
                    onPress={() => setStep(3)}
                  >
                    <Text style={styles.nextText}>Next</Text>

                    <ChevronRight size={18} color="#ffffff" />
                  </Pressable>
                </View>
              </View>
            )}

            {step === 3 && (
              <View>
                <Text style={styles.stepTitle}>Photos</Text>

                <Text style={styles.stepDescription}>
                  Manage the photos attached to this place and add new ones.
                </Text>

                <View style={styles.photoSection}>
                  <View style={styles.photoSectionHeader}>
                    <View style={styles.flex}>
                      <Text style={styles.sectionLabel}>Place Photos</Text>

                      <Text style={styles.photoCountText}>
                        {combinedImages.length} of {MAX_IMAGES} photos
                      </Text>
                    </View>

                    <Pressable
                      style={[
                        styles.addPhotosButton,
                        combinedImages.length >= MAX_IMAGES &&
                          styles.disabledAddPhotosButton,
                      ]}
                      disabled={combinedImages.length >= MAX_IMAGES}
                      onPress={handleAddPhotos}
                    >
                      <ImagePlus
                        size={17}
                        color={
                          combinedImages.length >= MAX_IMAGES
                            ? "#a1a1aa"
                            : "#2563eb"
                        }
                        strokeWidth={2}
                      />

                      <Text
                        style={[
                          styles.addPhotosButtonText,
                          combinedImages.length >= MAX_IMAGES &&
                            styles.disabledAddPhotosButtonText,
                        ]}
                      >
                        Add Photos
                      </Text>
                    </Pressable>
                  </View>

                  <PhotoCarousel
                    images={combinedImages}
                    index={photoIndex}
                    onIndexChange={setPhotoIndex}
                    onRemove={handleRemovePhoto}
                  />

                  {combinedImages.length < MAX_IMAGES && (
                    <Pressable
                      style={styles.uploadPhotosCard}
                      onPress={handleAddPhotos}
                    >
                      <View style={styles.uploadIconContainer}>
                        <ImagePlus
                          size={22}
                          color="#2563eb"
                          strokeWidth={1.8}
                        />
                      </View>

                      <View style={styles.uploadTextContainer}>
                        <Text style={styles.uploadTitle}>Add more photos</Text>

                        <Text style={styles.uploadDescription}>
                          JPG, PNG or WEBP • Maximum 5 MB per image
                        </Text>
                      </View>

                      <ChevronRight size={19} color="#a1a1aa" />
                    </Pressable>
                  )}

                  <View style={styles.photoInfo}>
                    <ImagePlus size={18} color="#2563eb" strokeWidth={1.8} />

                    <Text style={styles.photoInfoText}>
                      Newly selected photos are added to the carousel and
                      uploaded when you save the place.
                    </Text>
                  </View>
                </View>

                <View style={styles.navigationRow}>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => setStep(2)}
                  >
                    <ChevronLeft size={18} color="#18181b" />

                    <Text style={styles.secondaryButtonText}>Back</Text>
                  </Pressable>

                  <Pressable
                    style={styles.nextButton}
                    onPress={() => {
                      setPhotoIndex(0);
                      setStep(4);
                    }}
                  >
                    <Text style={styles.nextText}>Next</Text>

                    <ChevronRight size={18} color="#ffffff" />
                  </Pressable>
                </View>
              </View>
            )}

            {step === 4 && (
              <View>
                <Text style={styles.stepTitle}>Review Changes</Text>

                <Text style={styles.stepDescription}>
                  Review your changes before saving.
                </Text>

                <View style={styles.reviewCard}>
                  <Text style={styles.reviewCardTitle}>Basic Information</Text>

                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Name</Text>

                    <Text style={styles.reviewValue}>{placeName}</Text>
                  </View>

                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Category</Text>

                    <Text style={styles.reviewValue}>
                      {selectedCategory?.name ?? "Not selected"}
                    </Text>
                  </View>

                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Price</Text>

                    <Text style={styles.reviewValue}>
                      {PRICE_LABELS[priceRange]}
                    </Text>
                  </View>

                  <View style={styles.reviewDescription}>
                    <Text style={styles.reviewLabel}>Description</Text>

                    <Text style={styles.reviewDescriptionText}>
                      {description}
                    </Text>
                  </View>
                </View>

                <View style={styles.reviewCard}>
                  <Text style={styles.reviewCardTitle}>Location</Text>

                  {selectedLocation ? (
                    <>
                      <Text style={styles.reviewLocation}>
                        {selectedLocation.displayName}
                      </Text>

                      <Text style={styles.reviewLocationDetails}>
                        {selectedLocation.city}
                        {selectedLocation.state
                          ? `, ${selectedLocation.state}`
                          : ""}
                        {selectedLocation.country
                          ? `, ${selectedLocation.country}`
                          : ""}
                      </Text>

                      <Text style={styles.coordinates}>
                        {selectedLocation.latitude},{" "}
                        {selectedLocation.longitude}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.missingText}>No location selected</Text>
                  )}
                </View>

                <View style={styles.reviewCard}>
                  <View style={styles.reviewPhotosHeader}>
                    <View style={styles.flex}>
                      <Text style={styles.reviewCardTitle}>Photos</Text>

                      <Text style={styles.reviewPhotoCount}>
                        {combinedImages.length} of {MAX_IMAGES} photos
                      </Text>
                    </View>

                    <Pressable
                      style={styles.reviewEditButton}
                      onPress={() => {
                        setPhotoIndex(0);
                        setStep(3);
                      }}
                    >
                      <Pencil size={15} color="#2563eb" strokeWidth={2} />

                      <Text style={styles.reviewEditButtonText}>Edit</Text>
                    </Pressable>
                  </View>

                  <View style={styles.reviewCarousel}>
                    <PhotoCarousel
                      images={combinedImages}
                      index={photoIndex}
                      onIndexChange={setPhotoIndex}
                      onRemove={handleRemovePhoto}
                    />
                  </View>
                </View>

                <View style={styles.navigationRow}>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => setStep(3)}
                  >
                    <ChevronLeft size={18} color="#18181b" />

                    <Text style={styles.secondaryButtonText}>Back</Text>
                  </Pressable>

                  <Pressable
                    disabled={saving || uploadingImages}
                    style={[
                      styles.saveButton,
                      (saving || uploadingImages) && styles.disabledButton,
                    ]}
                    onPress={handleSave}
                  >
                    {saving || uploadingImages ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Save size={17} color="#ffffff" />
                    )}

                    <Text style={styles.saveButtonText}>
                      {uploadingImages
                        ? "Uploading Photos..."
                        : saving
                          ? "Saving..."
                          : "Save Changes"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          <Pressable style={styles.deleteButton} onPress={handleDelete}>
            <Trash2 size={17} color="#dc2626" />

            <Text style={styles.deleteButtonText}>Delete Place</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={showMapPicker}
        animationType="slide"
        onRequestClose={() => setShowMapPicker(false)}
      >
        <View style={styles.mapModal}>
          <View style={styles.mapHeader}>
            <View style={styles.flex}>
              <Text style={styles.mapTitle}>Pick on Map</Text>

              <Text style={styles.mapSubtitle}>
                Tap anywhere on the map to select a location.
              </Text>
            </View>

            <Pressable
              style={styles.mapClose}
              onPress={() => setShowMapPicker(false)}
            >
              <X size={20} color="#18181b" />
            </Pressable>
          </View>

          <Map
            style={styles.map}
            mapStyle="https://tiles.openfreemap.org/styles/liberty"
            onPress={handleMapPress}
            attribution
            compass
          >
            <Camera
              ref={mapCameraRef}
              initialViewState={{
                center: [mapLocation.longitude, mapLocation.latitude],
                zoom: 15,
              }}
            />

            <Marker
              id="selected-location"
              lngLat={[mapLocation.longitude, mapLocation.latitude]}
            >
              <View style={styles.mapMarker}>
                <MapPin
                  size={38}
                  color="#2563eb"
                  fill="#ffffff"
                  strokeWidth={2}
                />
              </View>
            </Marker>
          </Map>

          <View style={styles.mapBottom}>
            <View style={styles.coordinateRow}>
              <View style={styles.coordinateField}>
                <Text style={styles.coordinateLabel}>Latitude</Text>

                <TextInput
                  value={latitudeInput}
                  onChangeText={(value) =>
                    handleCoordinateChange("latitude", value)
                  }
                  keyboardType="numbers-and-punctuation"
                  placeholder="20.593700"
                  placeholderTextColor="#a1a1aa"
                  style={styles.coordinateInput}
                />
              </View>

              <View style={styles.coordinateField}>
                <Text style={styles.coordinateLabel}>Longitude</Text>

                <TextInput
                  value={longitudeInput}
                  onChangeText={(value) =>
                    handleCoordinateChange("longitude", value)
                  }
                  keyboardType="numbers-and-punctuation"
                  placeholder="78.962900"
                  placeholderTextColor="#a1a1aa"
                  style={styles.coordinateInput}
                />
              </View>
            </View>
            <View style={styles.mapSelected}>
              <View style={styles.mapPinContainer}>
                <MapPin size={19} color="#2563eb" />
              </View>

              <View style={styles.flex}>
                <Text style={styles.mapSelectedLabel}>Selected Location</Text>

                <Text style={styles.mapSelectedText} numberOfLines={2}>
                  {selectedLocation?.displayName ??
                    "Tap on the map to select a location"}
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.confirmLocationButton}
              onPress={() => setShowMapPicker(false)}
            >
              <Check size={18} color="#ffffff" />

              <Text style={styles.confirmLocationText}>Use This Location</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  flex: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 45,
  },

  pageHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },

  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 13,
  },

  pageHeaderText: {
    flex: 1,
  },

  title: {
    fontSize: 25,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: "#71717a",
  },

  progressSection: {
    marginBottom: 20,
  },

  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 7,
  },

  progressStep: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
  },

  progressPercent: {
    fontSize: 12,
    fontWeight: "600",
    color: "#71717a",
  },

  mapMarker: {
    alignItems: "center",
    justifyContent: "center",
  },

  progressTrack: {
    height: 7,
    overflow: "hidden",
    borderRadius: 99,
    backgroundColor: "#e4e4e7",
  },

  progressBar: {
    height: "100%",
    borderRadius: 99,
    backgroundColor: "#2563eb",
  },

  formCard: {
    padding: 18,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 22,
    backgroundColor: "#ffffff",
  },

  stepTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#18181b",
  },

  stepDescription: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: "#71717a",
  },

  field: {
    marginTop: 22,
  },

  label: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "600",
    color: "#3f3f46",
  },

  input: {
    minHeight: 51,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#fafafa",
    fontSize: 14,
    color: "#18181b",
  },

  textarea: {
    minHeight: 125,
    paddingTop: 13,
    paddingBottom: 13,
  },

  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },

  helperText: {
    fontSize: 11,
    color: "#71717a",
  },

  successText: {
    color: "#16a34a",
  },

  counter: {
    fontSize: 11,
    color: "#a1a1aa",
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 15,
  },

  loadingRowText: {
    fontSize: 13,
    color: "#71717a",
  },

  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 9,
  },

  categoryButton: {
    width: "48.5%",
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
  },

  categorySelected: {
    borderColor: "#2563eb",
    backgroundColor: "#eff6ff",
  },

  categoryText: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    color: "#3f3f46",
  },

  categoryTextSelected: {
    color: "#2563eb",
  },

  checkCircle: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 99,
    backgroundColor: "#2563eb",
  },

  priceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 9,
  },

  priceButton: {
    width: "48.5%",
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
  },

  priceSelected: {
    borderColor: "#2563eb",
    backgroundColor: "#eff6ff",
  },

  priceText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#3f3f46",
  },

  priceTextSelected: {
    color: "#2563eb",
  },

  navigationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 25,
  },

  coordinateRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },

  coordinateField: {
    flex: 1,
  },

  coordinateLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#71717a",
    marginBottom: 6,
  },

  coordinateInput: {
    height: 46,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 11,
    paddingHorizontal: 12,
    fontSize: 13,
    color: "#18181b",
    backgroundColor: "#fafafa",
  },

  nextButton: {
    minHeight: 47,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 18,
    borderRadius: 13,
    backgroundColor: "#2563eb",
  },

  nextText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },

  secondaryButton: {
    minHeight: 47,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 17,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 13,
  },

  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  disabledButton: {
    opacity: 0.45,
  },

  locationButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },

  currentLocationButton: {
    flex: 1,
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: "#2563eb",
  },

  currentLocationText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  pickMapButton: {
    flex: 1,
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
  },

  pickMapText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3f3f46",
  },

  searchBox: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
  },

  searchInput: {
    flex: 1,
    minHeight: 50,
    fontSize: 13,
    color: "#18181b",
  },

  searchResults: {
    marginTop: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 15,
  },

  searchResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f5",
  },

  searchResultContent: {
    flex: 1,
  },

  searchResultTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: "#18181b",
  },

  searchResultDetails: {
    marginTop: 3,
    fontSize: 11,
    color: "#71717a",
  },

  selectedLocationCard: {
    marginTop: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 18,
    backgroundColor: "#eff6ff",
  },

  selectedLocationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },

  selectedLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2563eb",
  },

  selectedTitle: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 21,
    color: "#18181b",
  },

  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 9,
    backgroundColor: "#ffffff",
  },

  editButtonText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#2563eb",
  },

  selectedAddress: {
    marginTop: 11,
    fontSize: 12,
    lineHeight: 18,
    color: "#52525b",
  },

  coordinates: {
    marginTop: 7,
    fontSize: 10,
    color: "#71717a",
  },

  manualCard: {
    marginTop: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 18,
    backgroundColor: "#eff6ff",
  },

  manualHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  manualTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#18181b",
  },

  manualLabel: {
    marginTop: 10,
    marginBottom: 6,
    fontSize: 11,
    fontWeight: "600",
    color: "#52525b",
  },

  manualInput: {
    minHeight: 45,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 11,
    backgroundColor: "#ffffff",
    fontSize: 13,
    color: "#18181b",
  },

  saveManualButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 15,
    borderRadius: 11,
    backgroundColor: "#2563eb",
  },

  saveManualText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  photoSection: {
    marginTop: 22,
  },

  photoSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  sectionLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  photoCountText: {
    marginTop: 3,
    fontSize: 11,
    color: "#71717a",
  },

  addPhotosButton: {
    minHeight: 38,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 10,
    backgroundColor: "#eff6ff",
  },

  addPhotosButtonText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#2563eb",
  },

  disabledAddPhotosButton: {
    borderColor: "#e4e4e7",
    backgroundColor: "#f4f4f5",
  },

  disabledAddPhotosButtonText: {
    color: "#a1a1aa",
  },

  carouselContainer: {
    width: "100%",
  },

  carousel: {
    width: "100%",
    aspectRatio: 16 / 9,
    overflow: "hidden",
    borderRadius: 18,
    backgroundColor: "#f4f4f5",
    position: "relative",
  },

  carouselImage: {
    width: "100%",
    height: "100%",
  },

  carouselCounter: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: "rgba(0,0,0,0.65)",
  },

  carouselCounterText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#ffffff",
  },

  carouselArrow: {
    position: "absolute",
    top: "50%",
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -21,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.94)",
  },

  carouselLeft: {
    left: 12,
  },

  carouselRight: {
    right: 12,
  },

  removePhotoButton: {
    position: "absolute",
    top: 12,
    left: 12,
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 99,
    backgroundColor: "rgba(220,38,38,0.92)",
  },

  newPhotoBadge: {
    position: "absolute",
    left: 12,
    bottom: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#2563eb",
  },

  newPhotoBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#ffffff",
  },

  carouselDots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginTop: 10,
  },

  carouselDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#d4d4d8",
  },

  carouselDotActive: {
    width: 18,
    backgroundColor: "#2563eb",
  },

  emptyPhotos: {
    width: "100%",
    aspectRatio: 16 / 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 18,
    backgroundColor: "#fafafa",
  },

  emptyPhotosText: {
    marginTop: 9,
    fontSize: 12,
    color: "#71717a",
  },

  uploadPhotosCard: {
    minHeight: 72,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 15,
    backgroundColor: "#ffffff",
  },

  uploadIconContainer: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#eff6ff",
  },

  uploadTextContainer: {
    flex: 1,
    marginLeft: 12,
  },

  uploadTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
  },

  uploadDescription: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 15,
    color: "#71717a",
  },

  photoInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 15,
    padding: 13,
    borderRadius: 13,
    backgroundColor: "#eff6ff",
  },

  photoInfoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#52525b",
  },

  reviewPhotosHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  reviewPhotoCount: {
    marginTop: 4,
    fontSize: 10,
    color: "#71717a",
  },

  reviewEditButton: {
    minHeight: 34,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 9,
    backgroundColor: "#ffffff",
  },

  reviewEditButtonText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#2563eb",
  },

  reviewCarousel: {
    marginTop: 14,
  },

  reviewCard: {
    marginTop: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    backgroundColor: "#fafafa",
  },

  reviewCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  reviewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 15,
    marginTop: 12,
  },

  reviewLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#71717a",
  },

  reviewValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "right",
    color: "#18181b",
  },

  reviewDescription: {
    marginTop: 14,
  },

  reviewDescriptionText: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    color: "#52525b",
  },

  reviewLocation: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    color: "#18181b",
  },

  reviewLocationDetails: {
    marginTop: 4,
    fontSize: 11,
    color: "#71717a",
  },

  missingText: {
    marginTop: 9,
    fontSize: 12,
    color: "#dc2626",
  },

  saveButton: {
    minHeight: 47,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 16,
    borderRadius: 13,
    backgroundColor: "#2563eb",
  },

  saveButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  deleteButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 17,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 14,
    backgroundColor: "#fff1f2",
  },

  deleteButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#dc2626",
  },

  primaryButton: {
    marginTop: 17,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: "#2563eb",
  },

  primaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#71717a",
  },

  errorTitle: {
    marginTop: 12,
    fontSize: 17,
    fontWeight: "700",
    color: "#18181b",
  },

  mapModal: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  mapHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
  },

  mapTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#18181b",
  },

  mapSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#71717a",
  },

  mapClose: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#f4f4f5",
  },

  map: {
    flex: 1,
  },

  mapBottom: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },

  mapSelected: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 13,
  },

  mapPinContainer: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#eff6ff",
  },

  mapSelectedLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#2563eb",
  },

  mapSelectedText: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: "#18181b",
  },

  confirmLocationButton: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 13,
    backgroundColor: "#2563eb",
  },

  confirmLocationText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },
});
