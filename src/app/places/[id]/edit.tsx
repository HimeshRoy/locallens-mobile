import {
  Camera,
  Map as MapLibreMap,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import { useQuery } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LocateFixed,
  MapPin,
  Pencil,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import api from "@/api/axios";
import { locationApi } from "@/api/location.api";
import { placesApi } from "@/api/places.api";
import EditablePhotoCarousel, {
  type EditablePhoto,
} from "@/components/place/EditablePhotoCarousel";
import { useAppTheme } from "@/hooks/use-theme";
import { useUpdatePlace } from "@/hooks/useUpdatePlace";

const BRAND_BLUE = "#1D4ED8";
const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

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

const STEP_LABELS = ["Details", "Location", "Photos", "Review"];

export default function EditPlaceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();

  const { id } = useLocalSearchParams<{ id: string }>();

  const [step, setStep] = useState(1);
  const [place, setPlace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [placeName, setPlaceName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priceRange, setPriceRange] = useState<PriceRange>("MODERATE");
  const [focusedField, setFocusedField] = useState<string | null>(null);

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
  const [latitudeInput, setLatitudeInput] = useState("20.5937");
  const [longitudeInput, setLongitudeInput] = useState("78.9629");

  const mapCameraRef = useRef<CameraRef>(null);

  const [newImages, setNewImages] = useState<
    { id: string; uri: string; name: string; type: string }[]
  >([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  const updatePlace = useUpdatePlace();

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await api.get("/categories");
      return response.data;
    },
  });

  const categories = categoriesData?.data ?? [];

  useEffect(() => {
    const loadPlace = async () => {
      if (!id) {
        setLoading(false);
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

          setSelectedLocation({
            displayName:
              data.address ??
              [data.city, data.state, data.country].filter(Boolean).join(", "),
            city: data.city ?? "",
            state: data.state ?? "",
            country: data.country ?? "",
            latitude,
            longitude,
          });
          setMapLocation({ latitude, longitude });
        }
      } catch (error: any) {
        console.log("Load Place Error:", error.response?.data ?? error.message);
      } finally {
        setLoading(false);
      }
    };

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

  const currentImages = place?.images ?? [];

  const editablePhotos: EditablePhoto[] = useMemo(
    () => [
      ...currentImages
        .map((image: any) => ({
          id: String(image.id),
          uri: image.imageUrl ?? image.url ?? image.src,
          isNew: false,
        }))
        .filter((img: EditablePhoto) => Boolean(img.uri)),
      ...newImages.map((image) => ({
        id: image.id,
        uri: image.uri,
        isNew: true,
      })),
    ],
    [currentImages, newImages],
  );

  const selectedCategory = categories.find(
    (category: any) => category.id === categoryId,
  );

  const canContinueStep1 =
    placeName.trim().length >= 3 &&
    categoryId.length > 0 &&
    description.trim().length >= 20;

  const canContinueStep2 = selectedLocation !== null;

  const handleBackNav = () => {
    if (step > 1) {
      setStep((prev) => prev - 1);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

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
      setMapLocation({ latitude, longitude });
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

    setMapLocation({ latitude, longitude });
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
      setMapLocation({ latitude, longitude });
    }
  };

  const openMapPicker = () => {
    const loc = selectedLocation
      ? {
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
        }
      : mapLocation;

    setMapLocation(loc);
    setLatitudeInput(loc.latitude.toFixed(6));
    setLongitudeInput(loc.longitude.toFixed(6));
    setShowMapPicker(true);

    setTimeout(() => {
      mapCameraRef.current?.flyTo({
        center: [loc.longitude, loc.latitude],
        zoom: 15,
        duration: 650,
      });
    }, 150);
  };

  const handleAddPhotos = async () => {
    const totalImages = editablePhotos.length;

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

    if (result.canceled || result.assets.length === 0) return;

    const validImages: {
      id: string;
      uri: string;
      name: string;
      type: string;
    }[] = [];

    for (const asset of result.assets) {
      if (!asset.uri) continue;

      if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE) {
        Alert.alert(
          "Image Too Large",
          `${asset.fileName ?? "One selected image"} exceeds 5 MB and was skipped.`,
        );
        continue;
      }

      const extension =
        asset.fileName?.split(".").pop()?.toLowerCase() ?? "jpg";

      validImages.push({
        id: `new-${Date.now()}-${validImages.length}-${asset.uri}`,
        uri: asset.uri,
        name:
          asset.fileName ??
          `place-${Date.now()}-${validImages.length}.${extension}`,
        type: asset.mimeType ?? "image/jpeg",
      });
    }

    if (validImages.length > 0) {
      setNewImages((previous) => [...previous, ...validImages]);
    }
  };

  const handleRemoveNewPhoto = (photoId: string) => {
    setNewImages((previous) => previous.filter((item) => item.id !== photoId));
  };

  const handleSave = async () => {
    if (!place || !selectedLocation) return;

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
          headers: { "Content-Type": "multipart/form-data" },
        });
        setUploadingImages(false);
      }

      Alert.alert("Place Updated", "Your changes have been saved.", [
        {
          text: "OK",
          onPress: () => router.replace(`/places/${place.slug}` as any),
        },
      ]);
    } catch (error: any) {
      setUploadingImages(false);
      console.log("Update Place Error:", error.response?.data ?? error.message);
      Alert.alert(
        "Update Failed",
        error.response?.data?.message ?? "Failed to update this place.",
      );
    } finally {
      setSaving(false);
      setUploadingImages(false);
    }
  };

  const handleDelete = () => {
    if (!place) return;

    Alert.alert(
      "Delete Place",
      `Are you sure you want to permanently delete "${place.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await placesApi.remove(place.id);
              router.replace("/(tabs)/profile" as any);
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

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading place...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!place) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View style={styles.center}>
          <View
            style={[
              styles.errorCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MapPin size={24} strokeWidth={1.7} color={colors.iconMuted} />
          </View>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Place not found
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.retryBtn, { backgroundColor: accentBg }]}
          >
            <Text style={[styles.retryBtnText, { color: accentFg }]}>
              Go Back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={handleBackNav}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.topBackBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <View style={styles.topCenter}>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Edit Place
          </Text>
          <Text style={[styles.topSub, { color: colors.textMuted }]}>
            Step {step} of 4 · {STEP_LABELS[step - 1]}
          </Text>
        </View>

        <View style={styles.topSpacer} />
      </View>

      {/* Slim Progress Bar */}
      <View style={[styles.progressTrack, { backgroundColor: colors.surface }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: accentBg,
              width: `${(step / 4) * 100}%`,
            },
          ]}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {/* STEP 1: DETAILS */}
          {step === 1 ? (
            <View style={styles.stepSection}>
              <View style={styles.stepHeader}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  Basic details
                </Text>
                <Text
                  style={[styles.stepSubtitle, { color: colors.textSecondary }]}
                >
                  Update the name, category, description, and price range.
                </Text>
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Place name
                  </Text>
                  <Text style={[styles.counter, { color: colors.textMuted }]}>
                    {placeName.length}/100
                  </Text>
                </View>

                <TextInput
                  value={placeName}
                  onChangeText={setPlaceName}
                  onFocus={() => setFocusedField("name")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter place name"
                  placeholderTextColor={colors.textMuted}
                  maxLength={100}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "name" ? accentBg : colors.border,
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.helperText,
                    {
                      color:
                        placeName.trim().length >= 3
                          ? colors.success
                          : colors.textMuted,
                    },
                  ]}
                >
                  {placeName.trim().length >= 3
                    ? "Name looks good"
                    : "Minimum 3 characters"}
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Category
                </Text>

                {categoriesLoading ? (
                  <View style={styles.inlineLoading}>
                    <ActivityIndicator size="small" color={accentBg} />
                    <Text
                      style={[
                        styles.inlineLoadingText,
                        { color: colors.textMuted },
                      ]}
                    >
                      Loading categories...
                    </Text>
                  </View>
                ) : (
                  <View style={styles.gridTwo}>
                    {categories.map((category: any) => {
                      const selected = category.id === categoryId;
                      return (
                        <Pressable
                          key={category.id}
                          onPress={() => setCategoryId(category.id)}
                          style={[
                            styles.choiceTile,
                            {
                              backgroundColor: selected
                                ? accentBg
                                : colors.surface,
                              borderColor: selected ? accentBg : colors.border,
                            },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.choiceText,
                              {
                                color: selected
                                  ? accentFg
                                  : colors.textSecondary,
                                fontWeight: selected ? "700" : "600",
                              },
                            ]}
                          >
                            {category.name}
                          </Text>
                          {selected ? (
                            <Check
                              size={15}
                              strokeWidth={2.6}
                              color={accentFg}
                            />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Description
                  </Text>
                  <Text style={[styles.counter, { color: colors.textMuted }]}>
                    {description.length}/500
                  </Text>
                </View>

                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  onFocus={() => setFocusedField("desc")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Describe what makes this place worth visiting"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  maxLength={500}
                  textAlignVertical="top"
                  style={[
                    styles.input,
                    styles.textarea,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "desc" ? accentBg : colors.border,
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.helperText,
                    {
                      color:
                        description.trim().length >= 20
                          ? colors.success
                          : colors.textMuted,
                    },
                  ]}
                >
                  {description.trim().length >= 20
                    ? "Detailed description ready"
                    : "Minimum 20 characters"}
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Price range
                </Text>

                <View style={styles.gridTwo}>
                  {PRICE_RANGES.map((price) => {
                    const selected = priceRange === price;
                    return (
                      <Pressable
                        key={price}
                        onPress={() => setPriceRange(price)}
                        style={[
                          styles.choiceTile,
                          {
                            backgroundColor: selected
                              ? accentBg
                              : colors.surface,
                            borderColor: selected ? accentBg : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.choiceText,
                            {
                              color: selected ? accentFg : colors.textSecondary,
                              fontWeight: selected ? "700" : "600",
                            },
                          ]}
                        >
                          {PRICE_LABELS[price]}
                        </Text>
                        {selected ? (
                          <Check size={15} strokeWidth={2.6} color={accentFg} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : null}

          {/* STEP 2: LOCATION */}
          {step === 2 ? (
            <View style={styles.stepSection}>
              <View style={styles.stepHeader}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  Location
                </Text>
                <Text
                  style={[styles.stepSubtitle, { color: colors.textSecondary }]}
                >
                  Use GPS, search an address, or drop a pin directly on the map.
                </Text>
              </View>

              <View style={styles.locationActions}>
                <Pressable
                  onPress={handleCurrentLocation}
                  disabled={locationLoading}
                  style={({ pressed }) => [
                    styles.locPrimaryBtn,
                    {
                      backgroundColor: accentBg,
                      opacity: locationLoading ? 0.6 : pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  {locationLoading ? (
                    <ActivityIndicator size="small" color={accentFg} />
                  ) : (
                    <LocateFixed size={17} strokeWidth={2.1} color={accentFg} />
                  )}
                  <Text style={[styles.locPrimaryText, { color: accentFg }]}>
                    {locationLoading ? "Detecting..." : "Current GPS"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={openMapPicker}
                  style={({ pressed }) => [
                    styles.locSecondaryBtn,
                    {
                      backgroundColor: pressed
                        ? colors.surfacePressed
                        : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <MapPin size={17} strokeWidth={2} color={colors.icon} />
                  <Text
                    style={[styles.locSecondaryText, { color: colors.text }]}
                  >
                    Pick on Map
                  </Text>
                </Pressable>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Search address
                </Text>

                <View
                  style={[
                    styles.searchBox,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        focusedField === "search" ? accentBg : colors.border,
                    },
                  ]}
                >
                  <Search size={17} strokeWidth={2} color={colors.iconMuted} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    onFocus={() => setFocusedField("search")}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Search city, area, or landmark"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.searchInput, { color: colors.text }]}
                  />
                  {searching ? (
                    <ActivityIndicator size="small" color={accentBg} />
                  ) : null}
                </View>

                {searchResults.length > 0 ? (
                  <View
                    style={[
                      styles.searchResultsCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {searchResults.map((location, index) => (
                      <Pressable
                        key={`${location.latitude}-${location.longitude}-${index}`}
                        onPress={() => handleSearchSelect(location)}
                        style={({ pressed }) => [
                          styles.searchResultRow,
                          {
                            borderBottomColor: colors.border,
                            borderBottomWidth:
                              index === searchResults.length - 1
                                ? 0
                                : StyleSheet.hairlineWidth,
                            backgroundColor: pressed
                              ? colors.surfacePressed
                              : "transparent",
                          },
                        ]}
                      >
                        <MapPin size={16} strokeWidth={2} color={accentBg} />
                        <View style={styles.flex}>
                          <Text
                            numberOfLines={2}
                            style={[
                              styles.searchResultTitle,
                              { color: colors.text },
                            ]}
                          >
                            {location.displayName}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.searchResultSub,
                              { color: colors.textMuted },
                            ]}
                          >
                            {[location.city, location.state, location.country]
                              .filter(Boolean)
                              .join(", ")}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              {selectedLocation && !editingManually ? (
                <View
                  style={[
                    styles.selectedCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.selectedHeader}>
                    <Text
                      style={[
                        styles.selectedEyebrow,
                        { color: colors.textMuted },
                      ]}
                    >
                      SELECTED LOCATION
                    </Text>

                    <Pressable
                      onPress={() => setEditingManually(true)}
                      style={[
                        styles.editChip,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Pencil size={12} strokeWidth={2} color={accentBg} />
                      <Text style={[styles.editChipText, { color: accentBg }]}>
                        Edit
                      </Text>
                    </Pressable>
                  </View>

                  <Text style={[styles.selectedTitle, { color: colors.text }]}>
                    {selectedLocation.displayName}
                  </Text>

                  <Text
                    style={[
                      styles.selectedMeta,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {[
                      selectedLocation.city,
                      selectedLocation.state,
                      selectedLocation.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>

                  <Text
                    style={[styles.coordsText, { color: colors.textMuted }]}
                  >
                    {selectedLocation.latitude.toFixed(6)},{" "}
                    {selectedLocation.longitude.toFixed(6)}
                  </Text>
                </View>
              ) : null}

              {selectedLocation && editingManually ? (
                <View
                  style={[
                    styles.selectedCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.selectedHeader}>
                    <Text
                      style={[
                        styles.selectedEyebrow,
                        { color: colors.textMuted },
                      ]}
                    >
                      EDIT ADDRESS MANUALLY
                    </Text>
                    <Pressable
                      onPress={() => setEditingManually(false)}
                      hitSlop={8}
                    >
                      <X size={18} strokeWidth={2} color={colors.iconMuted} />
                    </Pressable>
                  </View>

                  <View style={styles.manualFields}>
                    <View style={styles.manualField}>
                      <Text
                        style={[
                          styles.manualLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Address
                      </Text>
                      <TextInput
                        value={selectedLocation.displayName}
                        onChangeText={(value) =>
                          setSelectedLocation({
                            ...selectedLocation,
                            displayName: value,
                          })
                        }
                        style={[
                          styles.manualInput,
                          {
                            backgroundColor: colors.background,
                            color: colors.text,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.manualField}>
                      <Text
                        style={[
                          styles.manualLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        City
                      </Text>
                      <TextInput
                        value={selectedLocation.city}
                        onChangeText={(value) =>
                          setSelectedLocation({
                            ...selectedLocation,
                            city: value,
                          })
                        }
                        style={[
                          styles.manualInput,
                          {
                            backgroundColor: colors.background,
                            color: colors.text,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.manualField}>
                      <Text
                        style={[
                          styles.manualLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        State
                      </Text>
                      <TextInput
                        value={selectedLocation.state}
                        onChangeText={(value) =>
                          setSelectedLocation({
                            ...selectedLocation,
                            state: value,
                          })
                        }
                        style={[
                          styles.manualInput,
                          {
                            backgroundColor: colors.background,
                            color: colors.text,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.manualField}>
                      <Text
                        style={[
                          styles.manualLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Country
                      </Text>
                      <TextInput
                        value={selectedLocation.country}
                        onChangeText={(value) =>
                          setSelectedLocation({
                            ...selectedLocation,
                            country: value,
                          })
                        }
                        style={[
                          styles.manualInput,
                          {
                            backgroundColor: colors.background,
                            color: colors.text,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    </View>

                    <Pressable
                      onPress={() => setEditingManually(false)}
                      style={[
                        styles.saveManualBtn,
                        { backgroundColor: accentBg },
                      ]}
                    >
                      <Check size={16} strokeWidth={2.4} color={accentFg} />
                      <Text
                        style={[styles.saveManualText, { color: accentFg }]}
                      >
                        Apply Address
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* STEP 3: PHOTOS */}
          {step === 3 ? (
            <View style={styles.stepSection}>
              <View style={styles.stepHeader}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  Photos
                </Text>
                <Text
                  style={[styles.stepSubtitle, { color: colors.textSecondary }]}
                >
                  Swipe through existing photos or add new ones to upload when
                  you save.
                </Text>
              </View>

              <EditablePhotoCarousel
                photos={editablePhotos}
                onAdd={handleAddPhotos}
                onRemoveNew={handleRemoveNewPhoto}
                canAdd={editablePhotos.length < MAX_IMAGES}
                maxPhotos={MAX_IMAGES}
              />

              <View
                style={[
                  styles.noteBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.noteText, { color: colors.textSecondary }]}
                >
                  Newly added photos appear with a badge and are uploaded once
                  you confirm changes on the final step.
                </Text>
              </View>
            </View>
          ) : null}

          {/* STEP 4: REVIEW */}
          {step === 4 ? (
            <View style={styles.stepSection}>
              <View style={styles.stepHeader}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  Review changes
                </Text>
                <Text
                  style={[styles.stepSubtitle, { color: colors.textSecondary }]}
                >
                  Verify your updates before publishing them.
                </Text>
              </View>

              <View
                style={[
                  styles.reviewCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.reviewHeader}>
                  <Text
                    style={[
                      styles.selectedEyebrow,
                      { color: colors.textMuted },
                    ]}
                  >
                    DETAILS
                  </Text>
                  <Pressable onPress={() => setStep(1)} hitSlop={8}>
                    <Text style={[styles.editLink, { color: accentBg }]}>
                      Edit
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.reviewRow}>
                  <Text
                    style={[styles.reviewLabel, { color: colors.textMuted }]}
                  >
                    Name
                  </Text>
                  <Text style={[styles.reviewValue, { color: colors.text }]}>
                    {placeName}
                  </Text>
                </View>

                <View style={styles.reviewRow}>
                  <Text
                    style={[styles.reviewLabel, { color: colors.textMuted }]}
                  >
                    Category
                  </Text>
                  <Text style={[styles.reviewValue, { color: colors.text }]}>
                    {selectedCategory?.name ?? "Not selected"}
                  </Text>
                </View>

                <View style={styles.reviewRow}>
                  <Text
                    style={[styles.reviewLabel, { color: colors.textMuted }]}
                  >
                    Price
                  </Text>
                  <Text style={[styles.reviewValue, { color: colors.text }]}>
                    {PRICE_LABELS[priceRange]}
                  </Text>
                </View>

                <View
                  style={[
                    styles.reviewDivider,
                    { backgroundColor: colors.border },
                  ]}
                />

                <Text
                  style={[styles.reviewDesc, { color: colors.textSecondary }]}
                >
                  {description}
                </Text>
              </View>

              <View
                style={[
                  styles.reviewCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.reviewHeader}>
                  <Text
                    style={[
                      styles.selectedEyebrow,
                      { color: colors.textMuted },
                    ]}
                  >
                    LOCATION
                  </Text>
                  <Pressable onPress={() => setStep(2)} hitSlop={8}>
                    <Text style={[styles.editLink, { color: accentBg }]}>
                      Edit
                    </Text>
                  </Pressable>
                </View>

                {selectedLocation ? (
                  <>
                    <Text
                      style={[styles.selectedTitle, { color: colors.text }]}
                    >
                      {selectedLocation.displayName}
                    </Text>
                    <Text
                      style={[
                        styles.selectedMeta,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {[
                        selectedLocation.city,
                        selectedLocation.state,
                        selectedLocation.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.missingText, { color: colors.danger }]}>
                    No location selected
                  </Text>
                )}
              </View>

              <View
                style={[
                  styles.reviewCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.reviewHeader}>
                  <Text
                    style={[
                      styles.selectedEyebrow,
                      { color: colors.textMuted },
                    ]}
                  >
                    PHOTOS ({editablePhotos.length}/{MAX_IMAGES})
                  </Text>
                  <Pressable onPress={() => setStep(3)} hitSlop={8}>
                    <Text style={[styles.editLink, { color: accentBg }]}>
                      Manage
                    </Text>
                  </Pressable>
                </View>

                <Text
                  style={[styles.selectedMeta, { color: colors.textSecondary }]}
                >
                  {newImages.length > 0
                    ? `${newImages.length} new ${
                        newImages.length === 1 ? "photo" : "photos"
                      } queued for upload.`
                    : "Keeping current place photos."}
                </Text>
              </View>

              {/* Danger Zone */}
              <Pressable
                onPress={handleDelete}
                disabled={saving || uploadingImages}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  {
                    backgroundColor: colors.dangerSubtle,
                    borderColor: isDark ? "rgba(239, 68, 68, 0.3)" : "#FECACA",
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Trash2 size={16} strokeWidth={2} color={colors.danger} />
                <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
                  Delete Place
                </Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>

        {/* Bottom Step Footer */}
        <View
          style={[
            styles.footerBar,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          {step > 1 ? (
            <Pressable
              onPress={() => setStep((prev) => prev - 1)}
              disabled={saving || uploadingImages}
              style={({ pressed }) => [
                styles.footerSecondary,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <ArrowLeft size={17} strokeWidth={2.1} color={colors.text} />
              <Text
                style={[styles.footerSecondaryText, { color: colors.text }]}
              >
                Back
              </Text>
            </Pressable>
          ) : null}

          {step < 4 ? (
            <Pressable
              onPress={() => setStep((prev) => prev + 1)}
              disabled={
                (step === 1 && !canContinueStep1) ||
                (step === 2 && !canContinueStep2)
              }
              style={({ pressed }) => [
                styles.footerPrimary,
                {
                  backgroundColor: accentBg,
                  opacity:
                    (step === 1 && !canContinueStep1) ||
                    (step === 2 && !canContinueStep2)
                      ? 0.4
                      : pressed
                        ? 0.85
                        : 1,
                },
              ]}
            >
              <Text style={[styles.footerPrimaryText, { color: accentFg }]}>
                Continue
              </Text>
              <ArrowRight size={17} strokeWidth={2.2} color={accentFg} />
            </Pressable>
          ) : (
            <Pressable
              onPress={handleSave}
              disabled={saving || uploadingImages}
              style={({ pressed }) => [
                styles.footerPrimary,
                {
                  backgroundColor: accentBg,
                  opacity:
                    saving || uploadingImages ? 0.55 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {saving || uploadingImages ? (
                <ActivityIndicator size="small" color={accentFg} />
              ) : (
                <Save size={17} strokeWidth={2.1} color={accentFg} />
              )}
              <Text style={[styles.footerPrimaryText, { color: accentFg }]}>
                {uploadingImages
                  ? "Uploading Photos..."
                  : saving
                    ? "Saving..."
                    : "Save Changes"}
              </Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Map Picker Modal */}
      <Modal
        visible={showMapPicker}
        animationType="slide"
        onRequestClose={() => setShowMapPicker(false)}
      >
        <View style={[styles.mapModal, { backgroundColor: colors.background }]}>
          <View
            style={[
              styles.mapHeader,
              {
                paddingTop: Math.max(insets.top, 12) + 8,
                backgroundColor: colors.background,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View style={styles.flex}>
              <Text style={[styles.mapTitle, { color: colors.text }]}>
                Pick on Map
              </Text>
              <Text style={[styles.mapSub, { color: colors.textMuted }]}>
                Tap anywhere on the map to move the pin.
              </Text>
            </View>

            <Pressable
              onPress={() => setShowMapPicker(false)}
              hitSlop={8}
              style={[
                styles.mapCloseBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <X size={18} strokeWidth={2.2} color={colors.text} />
            </Pressable>
          </View>

          <MapLibreMap
            style={styles.flex}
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
                  color={BRAND_BLUE}
                  fill="#FFFFFF"
                  strokeWidth={2.2}
                />
              </View>
            </Marker>
          </MapLibreMap>

          <View
            style={[
              styles.mapBottom,
              {
                backgroundColor: colors.background,
                borderTopColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.coordRow}>
              <View style={styles.coordField}>
                <Text style={[styles.coordLabel, { color: colors.textMuted }]}>
                  Latitude
                </Text>
                <TextInput
                  value={latitudeInput}
                  onChangeText={(value) =>
                    handleCoordinateChange("latitude", value)
                  }
                  keyboardType="numbers-and-punctuation"
                  placeholder="Latitude"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.coordInput,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>

              <View style={styles.coordField}>
                <Text style={[styles.coordLabel, { color: colors.textMuted }]}>
                  Longitude
                </Text>
                <TextInput
                  value={longitudeInput}
                  onChangeText={(value) =>
                    handleCoordinateChange("longitude", value)
                  }
                  keyboardType="numbers-and-punctuation"
                  placeholder="Longitude"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.coordInput,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.mapSelectedRow}>
              <View
                style={[
                  styles.mapSelectedIcon,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <MapPin size={17} strokeWidth={2} color={accentBg} />
              </View>

              <View style={styles.flex}>
                <Text style={[styles.coordLabel, { color: colors.textMuted }]}>
                  SELECTED LOCATION
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.mapSelectedText, { color: colors.text }]}
                >
                  {selectedLocation?.displayName ??
                    "Tap on the map to select a location"}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => setShowMapPicker(false)}
              style={({ pressed }) => [
                styles.confirmLocBtn,
                {
                  backgroundColor: accentBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Check size={17} strokeWidth={2.4} color={accentFg} />
              <Text style={[styles.confirmLocText, { color: accentFg }]}>
                Use This Location
              </Text>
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
  },
  flex: {
    flex: 1,
  },
  topBar: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  topCenter: {
    alignItems: "center",
  },
  topTitle: {
    fontSize: 15.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  topSub: {
    marginTop: 1,
    fontSize: 11.5,
    fontWeight: "500",
  },
  topSpacer: {
    width: 36,
  },
  progressTrack: {
    height: 2,
    width: "100%",
  },
  progressFill: {
    height: "100%",
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 32,
  },
  stepSection: {
    gap: 20,
  },
  stepHeader: {
    gap: 5,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  stepSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  field: {
    gap: 8,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  counter: {
    fontSize: 11.5,
    fontWeight: "500",
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  textarea: {
    minHeight: 118,
    paddingTop: 12,
    paddingBottom: 12,
  },
  helperText: {
    fontSize: 12,
    fontWeight: "500",
  },
  inlineLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
  },
  inlineLoadingText: {
    fontSize: 13,
  },
  gridTwo: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 9,
  },
  choiceTile: {
    width: "48.6%",
    minHeight: 48,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  choiceText: {
    flex: 1,
    fontSize: 13.5,
  },
  locationActions: {
    flexDirection: "row",
    gap: 10,
  },
  locPrimaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  locPrimaryText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  locSecondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  locSecondaryText: {
    fontSize: 13.5,
    fontWeight: "600",
  },
  searchBox: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 14.5,
  },
  searchResultsCard: {
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  searchResultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  searchResultTitle: {
    fontSize: 13.5,
    fontWeight: "600",
    lineHeight: 18,
  },
  searchResultSub: {
    marginTop: 2,
    fontSize: 11.5,
  },
  selectedCard: {
    padding: 15,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  selectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectedEyebrow: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  editChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  editChipText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  selectedTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    lineHeight: 20,
  },
  selectedMeta: {
    fontSize: 13,
    lineHeight: 19,
  },
  coordsText: {
    marginTop: 2,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
  manualFields: {
    marginTop: 8,
    gap: 12,
  },
  manualField: {
    gap: 5,
  },
  manualLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  manualInput: {
    height: 44,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  saveManualBtn: {
    height: 44,
    borderRadius: 12,
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  saveManualText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  noteBox: {
    padding: 13,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  noteText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  reviewCard: {
    padding: 15,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  editLink: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  reviewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  reviewLabel: {
    fontSize: 12.5,
    fontWeight: "500",
  },
  reviewValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 13.5,
    fontWeight: "700",
  },
  reviewDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  reviewDesc: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  missingText: {
    fontSize: 13,
    fontWeight: "600",
  },
  deleteBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  footerBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerSecondary: {
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footerSecondaryText: {
    fontSize: 14,
    fontWeight: "600",
  },
  footerPrimary: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  footerPrimaryText: {
    fontSize: 14.5,
    fontWeight: "700",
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
  },
  errorCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  retryBtn: {
    marginTop: 18,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  mapModal: {
    flex: 1,
  },
  mapHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  mapTitle: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  mapSub: {
    marginTop: 2,
    fontSize: 12.5,
  },
  mapCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  mapMarker: {
    alignItems: "center",
    justifyContent: "center",
  },
  mapBottom: {
    paddingHorizontal: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  coordRow: {
    flexDirection: "row",
    gap: 10,
  },
  coordField: {
    flex: 1,
    gap: 5,
  },
  coordLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  coordInput: {
    height: 42,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  mapSelectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  mapSelectedIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  mapSelectedText: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  confirmLocBtn: {
    height: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  confirmLocText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
