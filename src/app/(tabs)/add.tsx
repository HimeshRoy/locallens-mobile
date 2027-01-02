import {
  Camera,
  Map as MapLibreMap,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowRight,
  Camera as CameraIcon,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  ImagePlus,
  LocateFixed,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react-native";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { categoriesApi } from "@/api/categories.api";
import { locationApi } from "@/api/location.api";
import { placeImageApi } from "@/api/place-image.api";
import { placesApi } from "@/api/places.api";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";
const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

type Step = 1 | 2 | 3 | 4;
type PublishStage = "idle" | "creating" | "uploading" | "success";
type Category = { id: string; name: string; slug?: string };
type NewImage = { id: string; uri: string; name: string; type: string };
type SelectedLocation = {
  displayName: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
};

const STEPS: {
  number: Step;
  short: string;
  title: string;
  subtitle: string;
}[] = [
  {
    number: 1,
    short: "Details",
    title: "Tell its story",
    subtitle: "Add a name, pick the best category, and share what stands out.",
  },
  {
    number: 2,
    short: "Location",
    title: "Pin on the map",
    subtitle: "Detect via GPS, search an address, or drop an exact pin.",
  },
  {
    number: 3,
    short: "Photos",
    title: "Curate photos",
    subtitle: "Reorder shots or pick your cover—first photo leads the feed.",
  },
  {
    number: 4,
    short: "Publish",
    title: "Preview & publish",
    subtitle: "Swipe your live card preview before sharing with LocalLens.",
  },
];

const PRICE_OPTIONS = [
  { value: "BUDGET", label: "Budget", symbol: "₹" },
  { value: "MODERATE", label: "Moderate", symbol: "₹₹" },
  { value: "EXPENSIVE", label: "Expensive", symbol: "₹₹₹" },
  { value: "LUXURY", label: "Luxury", symbol: "₹₹₹₹" },
] as const;

const VIBE_CHIPS = [
  "Hidden gem",
  "Best at sunset",
  "Great for photos",
  "Quiet spot",
  "Family friendly",
  "Parking available",
];

const showFeedback = (message: string) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  }
};

function ScalePressable({
  onPress,
  disabled,
  style,
  children,
  scaleTo = 0.97,
  accessibilityLabel,
}: {
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  scaleTo?: number;
  accessibilityLabel?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    Animated.timing(scale, {
      toValue,
      duration: 100,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => !disabled && animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export default function AddPlaceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();
  const queryClient = useQueryClient();

  const scrollRef = useRef<ScrollView>(null);
  const photoScrollRef = useRef<ScrollView>(null);
  const mapCameraRef = useRef<CameraRef>(null);
  const miniMapCameraRef = useRef<CameraRef>(null);

  const [step, setStep] = useState<Step>(1);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Smooth step & progress animations
  const stepOpacity = useRef(new Animated.Value(1)).current;
  const stepTranslateX = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;
  const successScale = useRef(new Animated.Value(0.7)).current;

  // Step 1
  const [placeName, setPlaceName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [priceRange, setPriceRange] = useState("");

  // Step 2
  const [selectedLocation, setSelectedLocation] =
    useState<SelectedLocation | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [manualMode, setManualMode] = useState(false);

  // Full-screen Map Modal
  const [mapVisible, setMapVisible] = useState(false);
  const [markerPosition, setMarkerPosition] = useState<[number, number] | null>(
    null,
  );
  const [mapPreviewAddress, setMapPreviewAddress] = useState("");
  const [reversingPin, setReversingPin] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    78.9629, 20.5937,
  ]);
  const [mapZoom, setMapZoom] = useState(4);
  const [mapSearchQuery, setMapSearchQuery] = useState("");
  const [mapSearching, setMapSearching] = useState(false);
  const [showCoordInputs, setShowCoordInputs] = useState(false);
  const [latitudeInput, setLatitudeInput] = useState("");
  const [longitudeInput, setLongitudeInput] = useState("");

  // Step 3
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [carouselWidth, setCarouselWidth] = useState(windowWidth - 32);
  const [showPhotoTips, setShowPhotoTips] = useState(false);

  // Step 4 / Publish Celebration
  const [previewPhotoIndex, setPreviewPhotoIndex] = useState(0);
  const [previewCardWidth, setPreviewCardWidth] = useState(windowWidth - 32);
  const [publishStage, setPublishStage] = useState<PublishStage>("idle");
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [publishedName, setPublishedName] = useState("");

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.getAll,
  });

  const categories: Category[] = Array.isArray(categoriesData?.data)
    ? categoriesData.data
    : Array.isArray(categoriesData)
      ? categoriesData
      : [];

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const selectedPriceMeta = PRICE_OPTIONS.find((p) => p.value === priceRange);

  const canContinueStep1 =
    placeName.trim().length >= 3 &&
    Boolean(categoryId) &&
    description.trim().length >= 20;

  const canContinueStep2 = Boolean(selectedLocation);

  const isDirty = Boolean(
    placeName.trim() ||
    categoryId ||
    description.trim() ||
    priceRange ||
    selectedLocation ||
    newImages.length > 0,
  );

  // Live Listing Readiness Score (0 - 100)
  const listingScore = useMemo(() => {
    let score = 0;
    if (placeName.trim().length >= 3) score += 20;
    if (categoryId) score += 15;
    if (description.trim().length >= 20) score += 20;
    if (description.trim().length >= 60) score += 5;
    if (priceRange) score += 10;
    if (selectedLocation) score += 15;
    if (newImages.length >= 1) score += 10;
    if (newImages.length >= 3) score += 5;
    return Math.min(100, score);
  }, [
    placeName,
    categoryId,
    description,
    priceRange,
    selectedLocation,
    newImages.length,
  ]);

  const scoreLabel =
    listingScore >= 90
      ? "Featured Ready"
      : listingScore >= 65
        ? "Looking Great"
        : listingScore >= 35
          ? "Good Start"
          : "Draft";

  // Smoothly animate top progress fill when step changes
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: step,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [step, progressAnim]);

  // Animate success badge pop
  useEffect(() => {
    if (publishStage === "success") {
      successScale.setValue(0.65);
      Animated.spring(successScale, {
        toValue: 1,
        stiffness: 280,
        damping: 18,
        useNativeDriver: true,
      }).start();
    }
  }, [publishStage, successScale]);

  // Keep mini-map preview synced with selectedLocation
  useEffect(() => {
    if (!selectedLocation || step !== 2) return;
    const timer = setTimeout(() => {
      miniMapCameraRef.current?.flyTo({
        center: [selectedLocation.longitude, selectedLocation.latitude],
        zoom: 15,
        duration: 500,
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [selectedLocation, step]);

  // Live debounced address search on Step 2
  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setSearchingLocation(true);
        const response = await locationApi.search(query);
        if (cancelled) return;
        const results =
          response?.data?.items ?? response?.data ?? response?.items ?? [];
        setSearchResults(Array.isArray(results) ? results : []);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearchingLocation(false);
      }
    }, 360);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Keep photo indices safely in bounds
  useEffect(() => {
    setPhotoIndex((cur) =>
      newImages.length ? Math.min(cur, newImages.length - 1) : 0,
    );
    setPreviewPhotoIndex((cur) =>
      newImages.length ? Math.min(cur, newImages.length - 1) : 0,
    );
  }, [newImages.length]);

  const goToStep = (next: Step) => {
    if (next === step) return;
    Keyboard.dismiss();

    const direction = next > step ? 1 : -1;
    setStep(next);

    stepOpacity.setValue(0);
    stepTranslateX.setValue(direction * 24);

    Animated.parallel([
      Animated.timing(stepOpacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(stepTranslateX, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }, 30);
  };

  const resetForm = () => {
    setStep(1);
    setPlaceName("");
    setCategoryId("");
    setDescription("");
    setPriceRange("");
    setSelectedLocation(null);
    setSearchQuery("");
    setSearchResults([]);
    setManualMode(false);
    setMarkerPosition(null);
    setMapPreviewAddress("");
    setMapSearchQuery("");
    setLatitudeInput("");
    setLongitudeInput("");
    setNewImages([]);
    setPhotoIndex(0);
    setPreviewPhotoIndex(0);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleConfirmReset = () => {
    Alert.alert("Clear Draft", "Start over and clear everything you entered?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: resetForm },
    ]);
  };

  const handleToggleVibeChip = (chip: string) => {
    setDescription((prev) => {
      const trimmed = prev.trim();
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) {
        return prev;
      }
      if (!trimmed) return `${chip}. `;
      const sep = /[.!?]$/.test(trimmed) ? " " : ". ";
      const combined = `${trimmed}${sep}${chip}. `;
      return combined.slice(0, 500);
    });
  };

  const selectLocation = (item: any) => {
    const location: SelectedLocation = {
      displayName: item.displayName ?? item.display_name ?? item.address ?? "",
      city: item.city ?? item.address?.city ?? "",
      state: item.state ?? item.address?.state ?? "",
      country: item.country ?? item.address?.country ?? "",
      latitude: Number(item.latitude ?? item.lat),
      longitude: Number(item.longitude ?? item.lon ?? item.lng),
    };
    setSelectedLocation(location);
    setSearchResults([]);
    setSearchQuery("");
    setManualMode(false);
    Keyboard.dismiss();
  };

  const handleUseCurrentLocation = async () => {
    try {
      setDetectingGps(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Location Permission",
          "Allow location access to detect your current position.",
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const response = await locationApi.reverse(
        position.coords.latitude,
        position.coords.longitude,
      );
      const data = response?.data ?? response;

      selectLocation({
        displayName:
          data?.displayName ?? data?.display_name ?? "Current Location",
        city: data?.city ?? "",
        state: data?.state ?? "",
        country: data?.country ?? "",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      showFeedback("Location detected via GPS.");
    } catch {
      Alert.alert("Location Error", "Unable to detect your current location.");
    } finally {
      setDetectingGps(false);
    }
  };

  const reverseLookupPreview = async (lat: number, lng: number) => {
    try {
      setReversingPin(true);
      const response = await locationApi.reverse(lat, lng);
      const data = response?.data ?? response;
      const label =
        data?.displayName ??
        data?.display_name ??
        [data?.city, data?.state, data?.country].filter(Boolean).join(", ");
      setMapPreviewAddress(label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } catch {
      setMapPreviewAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      setReversingPin(false);
    }
  };

  const openMapModal = async () => {
    Keyboard.dismiss();
    setShowCoordInputs(false);
    setMapSearchQuery("");
    setMapVisible(true);

    if (selectedLocation) {
      const center: [number, number] = [
        selectedLocation.longitude,
        selectedLocation.latitude,
      ];
      setMarkerPosition([
        selectedLocation.latitude,
        selectedLocation.longitude,
      ]);
      setLatitudeInput(selectedLocation.latitude.toFixed(6));
      setLongitudeInput(selectedLocation.longitude.toFixed(6));
      setMapPreviewAddress(selectedLocation.displayName);
      setMapCenter(center);
      setMapZoom(15);

      setTimeout(() => {
        mapCameraRef.current?.flyTo({ center, zoom: 15, duration: 650 });
      }, 150);
      return;
    }

    await centerMapOnGps();
  };

  const centerMapOnGps = async () => {
    try {
      setReversingPin(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setReversingPin(false);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const center: [number, number] = [lng, lat];

      setMarkerPosition([lat, lng]);
      setLatitudeInput(lat.toFixed(6));
      setLongitudeInput(lng.toFixed(6));
      setMapCenter(center);
      setMapZoom(15);

      setTimeout(() => {
        mapCameraRef.current?.flyTo({ center, zoom: 15, duration: 700 });
      }, 120);

      await reverseLookupPreview(lat, lng);
    } catch {
      setReversingPin(false);
    }
  };

  const handleMapSearch = async () => {
    const q = mapSearchQuery.trim();
    if (!q) return;
    Keyboard.dismiss();

    try {
      setMapSearching(true);
      const response = await locationApi.search(q);
      const results =
        response?.data?.items ?? response?.data ?? response?.items ?? [];

      if (!Array.isArray(results) || !results.length) {
        Alert.alert("Not Found", "No locations matched that search.");
        return;
      }

      const first = results[0];
      const lat = Number(first.latitude ?? first.lat);
      const lng = Number(first.longitude ?? first.lon ?? first.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const center: [number, number] = [lng, lat];
      setMarkerPosition([lat, lng]);
      setLatitudeInput(lat.toFixed(6));
      setLongitudeInput(lng.toFixed(6));
      setMapCenter(center);
      setMapZoom(15);
      setMapPreviewAddress(
        first.displayName ?? first.display_name ?? first.address ?? q,
      );

      mapCameraRef.current?.flyTo({ center, zoom: 15, duration: 700 });
    } catch {
      Alert.alert("Search Failed", "Unable to search for that area.");
    } finally {
      setMapSearching(false);
    }
  };

  const handleApplyCoordinates = () => {
    const lat = Number(latitudeInput);
    const lng = Number(longitudeInput);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      Alert.alert(
        "Invalid Coordinates",
        "Enter valid latitude (-90 to 90) and longitude (-180 to 180).",
      );
      return;
    }

    Keyboard.dismiss();
    const center: [number, number] = [lng, lat];
    setMarkerPosition([lat, lng]);
    setMapCenter(center);
    setMapZoom(15);
    mapCameraRef.current?.flyTo({ center, zoom: 15, duration: 700 });
    reverseLookupPreview(lat, lng);
  };

  const handleMapPress = (event: any) => {
    const [lng, lat] = event.nativeEvent.lngLat;
    setMarkerPosition([lat, lng]);
    setLatitudeInput(lat.toFixed(6));
    setLongitudeInput(lng.toFixed(6));
    reverseLookupPreview(lat, lng);
  };

  const confirmMapLocation = async () => {
    if (!markerPosition) return;

    try {
      setReversingPin(true);
      const [lat, lng] = markerPosition;
      const response = await locationApi.reverse(lat, lng);
      const data = response?.data ?? response;

      selectLocation({
        displayName:
          data?.displayName ??
          data?.display_name ??
          mapPreviewAddress ??
          "Pinned Location",
        city: data?.city ?? "Unknown City",
        state: data?.state ?? "Unknown State",
        country: data?.country ?? "Unknown Country",
        latitude: lat,
        longitude: lng,
      });

      setMapVisible(false);
    } catch {
      Alert.alert(
        "Location Error",
        "Could not fetch the address for this pin. Try again.",
      );
    } finally {
      setReversingPin(false);
    }
  };

  const appendAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const valid: NewImage[] = [];

    for (const asset of assets) {
      if (!asset.uri) continue;
      if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE) {
        Alert.alert(
          "Image Too Large",
          `${asset.fileName ?? "Selected image"} exceeds 5 MB and was skipped.`,
        );
        continue;
      }

      const extension =
        asset.fileName?.split(".").pop()?.toLowerCase() ?? "jpg";

      valid.push({
        id: `img-${Date.now()}-${valid.length}-${asset.uri}`,
        uri: asset.uri,
        name:
          asset.fileName ?? `place-${Date.now()}-${valid.length}.${extension}`,
        type: asset.mimeType ?? "image/jpeg",
      });
    }

    if (valid.length > 0) {
      setNewImages((prev) => [...prev, ...valid].slice(0, MAX_IMAGES));
    }
  };

  const handlePickFromGallery = async () => {
    const remaining = MAX_IMAGES - newImages.length;
    if (remaining <= 0) {
      Alert.alert("Limit Reached", `You can add up to ${MAX_IMAGES} photos.`);
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission Required",
        "Allow photo library access to select photos.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.9,
    });

    if (!result.canceled && result.assets.length > 0) {
      appendAssets(result.assets);
    }
  };

  const handleTakePhoto = async () => {
    if (newImages.length >= MAX_IMAGES) {
      Alert.alert("Limit Reached", `You can add up to ${MAX_IMAGES} photos.`);
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission Required",
        "Allow camera access to capture a photo.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });

    if (!result.canceled && result.assets.length > 0) {
      appendAssets(result.assets);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setNewImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMakeCover = (index: number) => {
    if (index <= 0 || index >= newImages.length) return;
    setNewImages((prev) => {
      const picked = prev[index];
      return [picked, ...prev.filter((_, i) => i !== index)];
    });
    setPhotoIndex(0);
    photoScrollRef.current?.scrollTo({ x: 0, animated: true });
    showFeedback("Updated cover photo.");
  };

  const handleMovePhoto = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= newImages.length) return;

    setNewImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
    setPhotoIndex(target);
    photoScrollRef.current?.scrollTo({
      x: target * carouselWidth,
      animated: true,
    });
  };

  const handleCarouselLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - carouselWidth) > 1) {
      setCarouselWidth(w);
    }
  };

  const handlePreviewCardLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - previewCardWidth) > 1) {
      setPreviewCardWidth(w);
    }
  };

  const handlePhotoScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (carouselWidth <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / carouselWidth);
    if (next !== photoIndex && next >= 0 && next < newImages.length) {
      setPhotoIndex(next);
    }
  };

  const handlePreviewPhotoScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (previewCardWidth <= 0) return;
    const next = Math.round(
      event.nativeEvent.contentOffset.x / previewCardWidth,
    );
    if (next !== previewPhotoIndex && next >= 0 && next < newImages.length) {
      setPreviewPhotoIndex(next);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!canContinueStep1) {
        Alert.alert(
          "Almost there",
          "Add a name (3+ chars), select a category, and write a description (20+ chars).",
        );
        return;
      }
      goToStep(2);
      return;
    }
    if (step === 2) {
      if (!canContinueStep2) {
        Alert.alert(
          "Location Required",
          "Select a location using GPS, search, or the map picker.",
        );
        return;
      }
      goToStep(3);
      return;
    }
    if (step === 3) {
      setPreviewPhotoIndex(0);
      goToStep(4);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      goToStep((step - 1) as Step);
    }
  };

  const handlePublish = async () => {
    if (!canContinueStep1 || !canContinueStep2 || !selectedLocation) {
      Alert.alert(
        "Incomplete Information",
        "Complete all required details before publishing.",
      );
      return;
    }

    try {
      setPublishStage("creating");

      const response = await placesApi.create({
        name: placeName.trim(),
        description: description.trim(),
        categoryId,
        address: selectedLocation.displayName || "Address",
        city: selectedLocation.city || "City",
        state: selectedLocation.state || "State",
        country: selectedLocation.country || "Country",
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        priceRange: priceRange || undefined,
      });

      const createdPlace =
        response?.data?.place ?? response?.data ?? response?.place;
      const placeId = createdPlace?.id;
      const slug = createdPlace?.slug ?? null;

      if (!placeId) {
        throw new Error("Place was created but no place ID was returned.");
      }

      if (newImages.length > 0) {
        setPublishStage("uploading");
        await placeImageApi.upload(
          placeId,
          newImages.map(({ uri, name, type }) => ({ uri, name, type })),
        );
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["places"] }),
        queryClient.invalidateQueries({ queryKey: ["my-places"] }),
        queryClient.invalidateQueries({ queryKey: ["my-profile"] }),
      ]);

      setPublishedName(placeName.trim());
      setPublishedSlug(slug);
      setPublishStage("success");
    } catch (error: any) {
      setPublishStage("idle");
      Alert.alert(
        "Publish Failed",
        error?.response?.data?.message ??
          error?.message ??
          "Unable to publish this place right now.",
      );
    }
  };

  const handleFinishCelebration = (target: "place" | "profile" | "another") => {
    const slug = publishedSlug;
    setPublishStage("idle");
    setPublishedSlug(null);
    setPublishedName("");
    resetForm();

    if (target === "place" && slug) {
      router.push(`/places/${slug}` as any);
    } else if (target === "profile") {
      router.replace("/(tabs)/profile?tab=places" as any);
    }
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [1, 4],
    outputRange: ["25%", "100%"],
  });

  const descProgress = Math.min(description.trim().length / 20, 1);
  const currentStepMeta = STEPS[step - 1];
  const photoHeight = Math.round(carouselWidth * 0.65);
  const previewMediaHeight = Math.round(previewCardWidth * 0.62);
  const isPublishing =
    publishStage === "creating" || publishStage === "uploading";

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Sticky Animated Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View>
            <Text style={[styles.pageTitle, { color: colors.text }]}>
              Add Place
            </Text>
            <Text style={[styles.pageStepHint, { color: colors.textMuted }]}>
              Step {step} of 4 · {currentStepMeta.short}
            </Text>
          </View>

          <View style={styles.headerRight}>
            {/* Live Listing Readiness Pill */}
            <View
              style={[
                styles.scorePill,
                {
                  backgroundColor:
                    listingScore >= 90 ? colors.successSubtle : colors.surface,
                  borderColor:
                    listingScore >= 90 ? colors.success : colors.border,
                },
              ]}
            >
              <Sparkles
                size={12}
                strokeWidth={2.2}
                color={listingScore >= 90 ? colors.success : accentBg}
              />
              <Text
                allowFontScaling={false}
                style={[
                  styles.scorePillText,
                  {
                    color:
                      listingScore >= 90
                        ? colors.success
                        : colors.textSecondary,
                  },
                ]}
              >
                {listingScore}% · {scoreLabel}
              </Text>
            </View>

            {isDirty ? (
              <Pressable
                onPress={handleConfirmReset}
                hitSlop={8}
                accessibilityLabel="Reset form"
                style={({ pressed }) => [
                  styles.resetIconBtn,
                  {
                    backgroundColor: pressed
                      ? colors.surfacePressed
                      : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <RotateCcw
                  size={15}
                  strokeWidth={2.1}
                  color={colors.textMuted}
                />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Smooth Gliding Progress Track + Tappable Step Labels */}
        <View style={styles.stepperWrap}>
          <View
            style={[
              styles.progressRail,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Animated.View
              style={[
                styles.progressActiveFill,
                {
                  width: progressWidth,
                  backgroundColor: accentBg,
                },
              ]}
            />
          </View>

          <View style={styles.stepLabelsRow}>
            {STEPS.map((item) => {
              const isActive = item.number === step;
              const isDone = item.number < step;
              const canJump =
                isDone ||
                (item.number === 2 && canContinueStep1) ||
                (item.number === 3 && canContinueStep1 && canContinueStep2) ||
                (item.number === 4 && canContinueStep1 && canContinueStep2);

              return (
                <Pressable
                  key={item.number}
                  disabled={!canJump}
                  onPress={() => canJump && goToStep(item.number)}
                  hitSlop={6}
                  style={styles.stepLabelBtn}
                >
                  {isDone ? (
                    <Check size={11} strokeWidth={2.8} color={accentBg} />
                  ) : null}
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.stepperLabel,
                      {
                        color: isActive
                          ? colors.text
                          : isDone
                            ? colors.textSecondary
                            : colors.textMuted,
                        fontWeight: isActive ? "700" : "500",
                      },
                    ]}
                  >
                    {item.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Animated Step Body Container */}
          <Animated.View
            style={{
              opacity: stepOpacity,
              transform: [{ translateX: stepTranslateX }],
            }}
          >
            {/* Step Headline */}
            <View style={styles.stepIntro}>
              <Text style={[styles.stepHeading, { color: colors.text }]}>
                {currentStepMeta.title}
              </Text>
              <Text
                style={[styles.stepSubheading, { color: colors.textSecondary }]}
              >
                {currentStepMeta.subtitle}
              </Text>
            </View>

            {/* ================= STEP 1: DETAILS ================= */}
            {step === 1 ? (
              <View style={styles.stepBody}>
                {/* Place Name */}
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
                    placeholder="Enter the official place name"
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

                  <View style={styles.statusRow}>
                    {placeName.trim().length >= 3 ? (
                      <Check
                        size={13}
                        strokeWidth={2.6}
                        color={colors.success}
                      />
                    ) : null}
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
                        ? "Name is ready"
                        : "Minimum 3 characters"}
                    </Text>
                  </View>
                </View>

                {/* Category Grid */}
                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={[styles.label, { color: colors.text }]}>
                      Category
                    </Text>
                    {selectedCategory ? (
                      <Text style={[styles.selectedHint, { color: accentBg }]}>
                        {selectedCategory.name}
                      </Text>
                    ) : null}
                  </View>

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
                      {categories.map((cat) => {
                        const selected = cat.id === categoryId;
                        return (
                          <View key={cat.id} style={styles.gridItemHalf}>
                            <ScalePressable
                              onPress={() => setCategoryId(cat.id)}
                              style={[
                                styles.choiceTile,
                                {
                                  backgroundColor: selected
                                    ? accentBg
                                    : colors.surface,
                                  borderColor: selected
                                    ? accentBg
                                    : colors.border,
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
                                {cat.name}
                              </Text>
                              {selected ? (
                                <Check
                                  size={15}
                                  strokeWidth={2.6}
                                  color={accentFg}
                                />
                              ) : null}
                            </ScalePressable>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>

                {/* Description + Quick Vibe Boosters */}
                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={[styles.label, { color: colors.text }]}>
                      Description
                    </Text>
                    <Text style={[styles.counter, { color: colors.textMuted }]}>
                      {description.length}/500
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.descCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          focusedField === "desc" ? accentBg : colors.border,
                      },
                    ]}
                  >
                    <TextInput
                      value={description}
                      onChangeText={setDescription}
                      onFocus={() => setFocusedField("desc")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="What makes this place worth visiting? Share the vibe, specialties, or best time to go..."
                      placeholderTextColor={colors.textMuted}
                      multiline
                      maxLength={500}
                      textAlignVertical="top"
                      style={[styles.textareaInner, { color: colors.text }]}
                    />

                    {/* 20-char Live Readiness Bar */}
                    <View
                      style={[
                        styles.descMeterTrack,
                        { backgroundColor: colors.background },
                      ]}
                    >
                      <View
                        style={[
                          styles.descMeterFill,
                          {
                            width: `${Math.round(descProgress * 100)}%`,
                            backgroundColor:
                              descProgress >= 1 ? colors.success : accentBg,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.statusRow}>
                    {description.trim().length >= 20 ? (
                      <Check
                        size={13}
                        strokeWidth={2.6}
                        color={colors.success}
                      />
                    ) : null}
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
                        : `${Math.max(0, 20 - description.trim().length)} more characters to continue`}
                    </Text>
                  </View>

                  {/* Quick Highlight Chips */}
                  <View style={styles.vibeWrap}>
                    {VIBE_CHIPS.map((chip) => {
                      const used = description
                        .toLowerCase()
                        .includes(chip.toLowerCase());
                      return (
                        <Pressable
                          key={chip}
                          onPress={() => handleToggleVibeChip(chip)}
                          style={({ pressed }) => [
                            styles.vibeChip,
                            {
                              backgroundColor: used
                                ? colors.successSubtle
                                : colors.surface,
                              borderColor: used
                                ? colors.success
                                : colors.border,
                              opacity: pressed ? 0.75 : 1,
                            },
                          ]}
                        >
                          {used ? (
                            <Check
                              size={11}
                              strokeWidth={2.6}
                              color={colors.success}
                            />
                          ) : (
                            <Sparkles
                              size={11}
                              strokeWidth={2}
                              color={colors.iconMuted}
                            />
                          )}
                          <Text
                            style={[
                              styles.vibeChipText,
                              {
                                color: used
                                  ? colors.success
                                  : colors.textSecondary,
                              },
                            ]}
                          >
                            {chip}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Price Range */}
                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={[styles.label, { color: colors.text }]}>
                      Price range
                    </Text>
                    <Text style={[styles.counter, { color: colors.textMuted }]}>
                      Optional
                    </Text>
                  </View>

                  <View style={styles.gridTwo}>
                    {PRICE_OPTIONS.map((price) => {
                      const selected = priceRange === price.value;
                      return (
                        <View key={price.value} style={styles.gridItemHalf}>
                          <ScalePressable
                            onPress={() =>
                              setPriceRange(selected ? "" : price.value)
                            }
                            style={[
                              styles.priceTile,
                              {
                                backgroundColor: selected
                                  ? accentBg
                                  : colors.surface,
                                borderColor: selected
                                  ? accentBg
                                  : colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.priceSymbol,
                                { color: selected ? accentFg : colors.text },
                              ]}
                            >
                              {price.symbol}
                            </Text>
                            <Text
                              style={[
                                styles.priceLabel,
                                {
                                  color: selected
                                    ? accentFg
                                    : colors.textSecondary,
                                  fontWeight: selected ? "700" : "500",
                                },
                              ]}
                            >
                              {price.label}
                            </Text>
                          </ScalePressable>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            {/* ================= STEP 2: LOCATION ================= */}
            {step === 2 ? (
              <View style={styles.stepBody}>
                {/* Action Cards */}
                <View style={styles.locActionsRow}>
                  <View style={styles.flex}>
                    <ScalePressable
                      onPress={handleUseCurrentLocation}
                      disabled={detectingGps}
                      style={[
                        styles.locActionCard,
                        {
                          backgroundColor: accentBg,
                          borderColor: accentBg,
                          opacity: detectingGps ? 0.65 : 1,
                        },
                      ]}
                    >
                      {detectingGps ? (
                        <ActivityIndicator size="small" color={accentFg} />
                      ) : (
                        <LocateFixed
                          size={20}
                          strokeWidth={2.1}
                          color={accentFg}
                        />
                      )}
                      <Text
                        style={[styles.locActionTitle, { color: accentFg }]}
                      >
                        {detectingGps ? "Detecting..." : "Current GPS"}
                      </Text>
                      <Text
                        style={[
                          styles.locActionSub,
                          { color: accentFg, opacity: 0.78 },
                        ]}
                      >
                        Instant pin drop
                      </Text>
                    </ScalePressable>
                  </View>

                  <View style={styles.flex}>
                    <ScalePressable
                      onPress={openMapModal}
                      style={[
                        styles.locActionCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <MapPin size={20} strokeWidth={2.1} color={accentBg} />
                      <Text
                        style={[styles.locActionTitle, { color: colors.text }]}
                      >
                        Pin on Map
                      </Text>
                      <Text
                        style={[
                          styles.locActionSub,
                          { color: colors.textMuted },
                        ]}
                      >
                        Full-screen picker
                      </Text>
                    </ScalePressable>
                  </View>
                </View>

                {/* Live Address Search */}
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
                    <Search
                      size={17}
                      strokeWidth={2}
                      color={colors.iconMuted}
                    />
                    <TextInput
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      onFocus={() => setFocusedField("search")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Search city, neighborhood, or landmark..."
                      placeholderTextColor={colors.textMuted}
                      returnKeyType="search"
                      style={[styles.searchInput, { color: colors.text }]}
                    />
                    {searchingLocation ? (
                      <ActivityIndicator size="small" color={accentBg} />
                    ) : searchQuery.length > 0 ? (
                      <Pressable
                        onPress={() => {
                          setSearchQuery("");
                          setSearchResults([]);
                        }}
                        hitSlop={10}
                      >
                        <X
                          size={16}
                          strokeWidth={2.2}
                          color={colors.iconMuted}
                        />
                      </Pressable>
                    ) : null}
                  </View>

                  {searchResults.length > 0 ? (
                    <View
                      style={[
                        styles.searchDropdown,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      {searchResults.map((item, idx) => (
                        <Pressable
                          key={`${item.displayName ?? item.display_name ?? idx}-${idx}`}
                          onPress={() => selectLocation(item)}
                          style={({ pressed }) => [
                            styles.searchResultRow,
                            {
                              borderBottomColor: colors.border,
                              borderBottomWidth:
                                idx === searchResults.length - 1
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
                              {item.displayName ??
                                item.display_name ??
                                item.address ??
                                "Location"}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>

                {/* Live Mini-Map Preview + Selected Location Details */}
                {selectedLocation ? (
                  <View
                    style={[
                      styles.selectedLocCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {/* Non-blocking Live Mini-Map Snapshot */}
                    <Pressable
                      onPress={openMapModal}
                      style={[
                        styles.miniMapWrap,
                        { borderBottomColor: colors.border },
                      ]}
                    >
                      <View pointerEvents="none" style={styles.flex}>
                        <MapLibreMap
                          style={styles.flex}
                          mapStyle="https://tiles.openfreemap.org/styles/liberty"
                          attribution={false}
                          compass={false}
                        >
                          <Camera
                            ref={miniMapCameraRef}
                            initialViewState={{
                              center: [
                                selectedLocation.longitude,
                                selectedLocation.latitude,
                              ],
                              zoom: 15,
                            }}
                          />
                          <Marker
                            id="mini-preview-pin"
                            lngLat={[
                              selectedLocation.longitude,
                              selectedLocation.latitude,
                            ]}
                          >
                            <View style={styles.mapPinWrap}>
                              <MapPin
                                size={32}
                                color={BRAND_BLUE}
                                fill="#FFFFFF"
                                strokeWidth={2.2}
                              />
                            </View>
                          </Marker>
                        </MapLibreMap>
                      </View>

                      <View style={styles.adjustPinPill}>
                        <MapPin size={12} strokeWidth={2.3} color="#FFFFFF" />
                        <Text style={styles.adjustPinText}>Adjust Pin</Text>
                      </View>
                    </Pressable>

                    <View style={styles.selectedLocBody}>
                      <View style={styles.selectedLocHeader}>
                        <View style={styles.selectedLocBadge}>
                          <CheckCircle2
                            size={14}
                            strokeWidth={2.2}
                            color={colors.success}
                          />
                          <Text
                            style={[
                              styles.selectedLocEyebrow,
                              { color: colors.textMuted },
                            ]}
                          >
                            PINNED LOCATION
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => setManualMode((prev) => !prev)}
                          style={[
                            styles.editSmallPill,
                            {
                              backgroundColor: colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Pencil
                            size={12}
                            strokeWidth={2.1}
                            color={accentBg}
                          />
                          <Text
                            style={[styles.editSmallText, { color: accentBg }]}
                          >
                            {manualMode ? "Done" : "Edit Text"}
                          </Text>
                        </Pressable>
                      </View>

                      {manualMode ? (
                        <View style={styles.manualGrid}>
                          <View style={styles.manualField}>
                            <Text
                              style={[
                                styles.manualLabel,
                                { color: colors.textMuted },
                              ]}
                            >
                              Address
                            </Text>
                            <TextInput
                              value={selectedLocation.displayName}
                              onChangeText={(value) =>
                                setSelectedLocation((cur) =>
                                  cur ? { ...cur, displayName: value } : cur,
                                )
                              }
                              placeholder="Street or area"
                              placeholderTextColor={colors.textMuted}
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

                          <View style={styles.twoCol}>
                            <View style={[styles.manualField, styles.flex]}>
                              <Text
                                style={[
                                  styles.manualLabel,
                                  { color: colors.textMuted },
                                ]}
                              >
                                City
                              </Text>
                              <TextInput
                                value={selectedLocation.city}
                                onChangeText={(value) =>
                                  setSelectedLocation((cur) =>
                                    cur ? { ...cur, city: value } : cur,
                                  )
                                }
                                placeholder="City"
                                placeholderTextColor={colors.textMuted}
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

                            <View style={[styles.manualField, styles.flex]}>
                              <Text
                                style={[
                                  styles.manualLabel,
                                  { color: colors.textMuted },
                                ]}
                              >
                                State
                              </Text>
                              <TextInput
                                value={selectedLocation.state}
                                onChangeText={(value) =>
                                  setSelectedLocation((cur) =>
                                    cur ? { ...cur, state: value } : cur,
                                  )
                                }
                                placeholder="State"
                                placeholderTextColor={colors.textMuted}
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
                          </View>

                          <View style={styles.manualField}>
                            <Text
                              style={[
                                styles.manualLabel,
                                { color: colors.textMuted },
                              ]}
                            >
                              Country
                            </Text>
                            <TextInput
                              value={selectedLocation.country}
                              onChangeText={(value) =>
                                setSelectedLocation((cur) =>
                                  cur ? { ...cur, country: value } : cur,
                                )
                              }
                              placeholder="Country"
                              placeholderTextColor={colors.textMuted}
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
                        </View>
                      ) : (
                        <>
                          <Text
                            style={[
                              styles.selectedLocTitle,
                              { color: colors.text },
                            ]}
                          >
                            {selectedLocation.displayName}
                          </Text>

                          <Text
                            style={[
                              styles.selectedLocMeta,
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
                      )}

                      <View
                        style={[
                          styles.coordsBadge,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Compass
                          size={12}
                          strokeWidth={2}
                          color={colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.coordsText,
                            { color: colors.textMuted },
                          ]}
                        >
                          {selectedLocation.latitude.toFixed(5)},{" "}
                          {selectedLocation.longitude.toFixed(5)}
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* ================= STEP 3: PHOTO STUDIO ================= */}
            {step === 3 ? (
              <View style={styles.stepBody} onLayout={handleCarouselLayout}>
                <View style={styles.photoActionRow}>
                  <View style={styles.flex}>
                    <ScalePressable
                      onPress={handlePickFromGallery}
                      disabled={newImages.length >= MAX_IMAGES}
                      style={[
                        styles.photoSourceBtn,
                        {
                          backgroundColor: accentBg,
                          borderColor: accentBg,
                          opacity: newImages.length >= MAX_IMAGES ? 0.4 : 1,
                        },
                      ]}
                    >
                      <ImagePlus size={18} strokeWidth={2.1} color={accentFg} />
                      <Text
                        style={[styles.photoSourceText, { color: accentFg }]}
                      >
                        Photo Library
                      </Text>
                    </ScalePressable>
                  </View>

                  <View style={styles.flex}>
                    <ScalePressable
                      onPress={handleTakePhoto}
                      disabled={newImages.length >= MAX_IMAGES}
                      style={[
                        styles.photoSourceBtn,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          opacity: newImages.length >= MAX_IMAGES ? 0.4 : 1,
                        },
                      ]}
                    >
                      <CameraIcon
                        size={18}
                        strokeWidth={2}
                        color={colors.icon}
                      />
                      <Text
                        style={[styles.photoSourceText, { color: colors.text }]}
                      >
                        Camera
                      </Text>
                    </ScalePressable>
                  </View>
                </View>

                {newImages.length > 0 ? (
                  <View style={styles.photoStageWrap}>
                    <View
                      style={[
                        styles.photoStage,
                        {
                          height: photoHeight,
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <ScrollView
                        ref={photoScrollRef}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        decelerationRate="fast"
                        scrollEventThrottle={16}
                        onScroll={handlePhotoScroll}
                      >
                        {newImages.map((img) => (
                          <Image
                            key={img.id}
                            source={{ uri: img.uri }}
                            style={{
                              width: carouselWidth,
                              height: photoHeight,
                              resizeMode: "cover",
                            }}
                          />
                        ))}
                      </ScrollView>

                      {/* Top Overlay */}
                      <View
                        pointerEvents="box-none"
                        style={styles.stageTopControls}
                      >
                        <View style={styles.stagePill}>
                          <Text style={styles.stagePillText}>
                            {photoIndex + 1} / {newImages.length}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => handleRemovePhoto(photoIndex)}
                          hitSlop={8}
                          accessibilityLabel="Remove photo"
                          style={styles.stageTrashBtn}
                        >
                          <Trash2 size={15} strokeWidth={2.2} color="#FFFFFF" />
                        </Pressable>
                      </View>

                      {/* Bottom Controls: Cover + Reorder */}
                      <View
                        pointerEvents="box-none"
                        style={styles.stageBottomControls}
                      >
                        {photoIndex === 0 ? (
                          <View
                            style={[
                              styles.coverTag,
                              { backgroundColor: accentBg },
                            ]}
                          >
                            <Star
                              size={11}
                              strokeWidth={2.2}
                              color={STAR_YELLOW}
                              fill={STAR_YELLOW}
                            />
                            <Text
                              style={[styles.coverTagText, { color: accentFg }]}
                            >
                              Cover Photo
                            </Text>
                          </View>
                        ) : (
                          <Pressable
                            onPress={() => handleMakeCover(photoIndex)}
                            style={styles.makeCoverBtn}
                          >
                            <Text style={styles.makeCoverText}>
                              Set as Cover
                            </Text>
                          </Pressable>
                        )}

                        {newImages.length > 1 ? (
                          <View style={styles.reorderGroup}>
                            <Pressable
                              disabled={photoIndex === 0}
                              onPress={() => handleMovePhoto(photoIndex, -1)}
                              hitSlop={6}
                              style={[
                                styles.reorderBtn,
                                photoIndex === 0 && styles.reorderDisabled,
                              ]}
                            >
                              <ChevronLeft size={16} color="#FFFFFF" />
                            </Pressable>
                            <Pressable
                              disabled={photoIndex === newImages.length - 1}
                              onPress={() => handleMovePhoto(photoIndex, 1)}
                              hitSlop={6}
                              style={[
                                styles.reorderBtn,
                                photoIndex === newImages.length - 1 &&
                                  styles.reorderDisabled,
                              ]}
                            >
                              <ChevronRight size={16} color="#FFFFFF" />
                            </Pressable>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    {/* Interactive Thumbnail Rail */}
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.thumbStrip}
                    >
                      {newImages.map((img, idx) => {
                        const active = idx === photoIndex;
                        return (
                          <Pressable
                            key={img.id}
                            onPress={() => {
                              setPhotoIndex(idx);
                              photoScrollRef.current?.scrollTo({
                                x: idx * carouselWidth,
                                animated: true,
                              });
                            }}
                            style={[
                              styles.thumbWrap,
                              {
                                borderColor: active ? accentBg : colors.border,
                                borderWidth: active
                                  ? 2
                                  : StyleSheet.hairlineWidth,
                              },
                            ]}
                          >
                            <Image
                              source={{ uri: img.uri }}
                              style={styles.thumbImg}
                            />
                            {idx === 0 ? (
                              <View style={styles.thumbCoverBadge}>
                                <Star
                                  size={9}
                                  color={STAR_YELLOW}
                                  fill={STAR_YELLOW}
                                />
                              </View>
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : (
                  <ScalePressable
                    onPress={handlePickFromGallery}
                    style={[
                      styles.emptyDropzone,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.emptyDropIcon,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <ImagePlus size={26} strokeWidth={1.7} color={accentBg} />
                    </View>
                    <Text
                      style={[styles.emptyDropTitle, { color: colors.text }]}
                    >
                      Add up to {MAX_IMAGES} photos
                    </Text>
                    <Text
                      style={[styles.emptyDropSub, { color: colors.textMuted }]}
                    >
                      Places with 3+ crisp photos get discovered far more often.
                    </Text>
                  </ScalePressable>
                )}

                {/* Collapsible Photo Tips Card */}
                <Pressable
                  onPress={() => setShowPhotoTips((prev) => !prev)}
                  style={[
                    styles.tipsCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.tipsHeader}>
                    <View style={styles.tipsLeft}>
                      <Sparkles size={14} strokeWidth={2.2} color={accentBg} />
                      <Text style={[styles.tipsTitle, { color: colors.text }]}>
                        Photo guidelines ({newImages.length}/{MAX_IMAGES})
                      </Text>
                    </View>
                    {showPhotoTips ? (
                      <ChevronUp size={16} color={colors.iconMuted} />
                    ) : (
                      <ChevronDown size={16} color={colors.iconMuted} />
                    )}
                  </View>

                  {showPhotoTips ? (
                    <Text
                      style={[styles.tipsBody, { color: colors.textSecondary }]}
                    >
                      • Lead with a clear exterior or wide atmosphere shot.
                      {"\n"}• Natural daylight makes colors look crisp in both
                      Light & Dark mode.{"\n"}• JPG, PNG, or WEBP up to 5 MB per
                      photo.
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            ) : null}

            {/* ================= STEP 4: LIVE PREVIEW & PUBLISH ================= */}
            {step === 4 ? (
              <View style={styles.stepBody}>
                {/* Interactive Live Feed Card Preview */}
                <View
                  onLayout={handlePreviewCardLayout}
                  style={[
                    styles.previewCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.previewMedia,
                      {
                        height: previewMediaHeight,
                        backgroundColor: colors.background,
                      },
                    ]}
                  >
                    {newImages.length > 0 ? (
                      <>
                        <ScrollView
                          horizontal
                          pagingEnabled
                          nestedScrollEnabled
                          showsHorizontalScrollIndicator={false}
                          scrollEventThrottle={16}
                          onScroll={handlePreviewPhotoScroll}
                        >
                          {newImages.map((img) => (
                            <Image
                              key={img.id}
                              source={{ uri: img.uri }}
                              style={{
                                width: previewCardWidth,
                                height: previewMediaHeight,
                                resizeMode: "cover",
                              }}
                            />
                          ))}
                        </ScrollView>

                        {newImages.length > 1 ? (
                          <View
                            pointerEvents="none"
                            style={styles.previewDotsRow}
                          >
                            {newImages.map((img, idx) => (
                              <View
                                key={img.id}
                                style={[
                                  styles.previewDot,
                                  idx === previewPhotoIndex &&
                                    styles.previewDotActive,
                                ]}
                              />
                            ))}
                          </View>
                        ) : null}
                      </>
                    ) : (
                      <View style={styles.previewNoImg}>
                        <MapPin
                          size={28}
                          strokeWidth={1.6}
                          color={colors.iconMuted}
                        />
                        <Text
                          style={[
                            styles.previewNoImgText,
                            { color: colors.textMuted },
                          ]}
                        >
                          No cover photo added
                        </Text>
                      </View>
                    )}

                    {selectedCategory?.name ? (
                      <View style={styles.previewCatPill}>
                        <Text style={styles.previewCatText}>
                          {selectedCategory.name}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.previewRatingPill}>
                      <Star
                        size={11}
                        strokeWidth={2}
                        color={STAR_YELLOW}
                        fill={STAR_YELLOW}
                      />
                      <Text style={styles.previewRatingText}>New</Text>
                    </View>
                  </View>

                  <View style={styles.previewContent}>
                    <View style={styles.previewTitleRow}>
                      <Text
                        numberOfLines={2}
                        style={[styles.previewName, { color: colors.text }]}
                      >
                        {placeName.trim()}
                      </Text>
                      {selectedPriceMeta ? (
                        <View
                          style={[
                            styles.previewPriceChip,
                            {
                              backgroundColor: colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.previewPriceText,
                              { color: colors.text },
                            ]}
                          >
                            {selectedPriceMeta.symbol} {selectedPriceMeta.label}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {selectedLocation ? (
                      <View style={styles.previewLocRow}>
                        <MapPin
                          size={13}
                          strokeWidth={2}
                          color={colors.textMuted}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.previewLocText,
                            { color: colors.textMuted },
                          ]}
                        >
                          {[
                            selectedLocation.city,
                            selectedLocation.state,
                            selectedLocation.country,
                          ]
                            .filter(Boolean)
                            .join(", ") || selectedLocation.displayName}
                        </Text>
                      </View>
                    ) : null}

                    <Text
                      numberOfLines={3}
                      style={[
                        styles.previewDesc,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {description.trim()}
                    </Text>
                  </View>
                </View>

                {/* Readiness Checklist with Quick Edit */}
                <View
                  style={[
                    styles.summaryGroup,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => goToStep(1)}
                    style={({ pressed }) => [
                      styles.summaryRow,
                      pressed && { backgroundColor: colors.surfacePressed },
                    ]}
                  >
                    <CheckCircle2
                      size={18}
                      strokeWidth={2.1}
                      color={colors.success}
                    />
                    <View style={styles.flex}>
                      <Text
                        style={[
                          styles.summaryLabel,
                          { color: colors.textMuted },
                        ]}
                      >
                        DETAILS
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.summaryValue, { color: colors.text }]}
                      >
                        {selectedCategory?.name ?? "No category"}
                        {selectedPriceMeta
                          ? ` · ${selectedPriceMeta.label}`
                          : ""}
                      </Text>
                    </View>
                    <Text style={[styles.summaryEdit, { color: accentBg }]}>
                      Edit
                    </Text>
                  </Pressable>

                  <View
                    style={[
                      styles.summaryDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />

                  <Pressable
                    onPress={() => goToStep(2)}
                    style={({ pressed }) => [
                      styles.summaryRow,
                      pressed && { backgroundColor: colors.surfacePressed },
                    ]}
                  >
                    <CheckCircle2
                      size={18}
                      strokeWidth={2.1}
                      color={colors.success}
                    />
                    <View style={styles.flex}>
                      <Text
                        style={[
                          styles.summaryLabel,
                          { color: colors.textMuted },
                        ]}
                      >
                        LOCATION
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.summaryValue, { color: colors.text }]}
                      >
                        {selectedLocation?.displayName || "Not selected"}
                      </Text>
                    </View>
                    <Text style={[styles.summaryEdit, { color: accentBg }]}>
                      Edit
                    </Text>
                  </Pressable>

                  <View
                    style={[
                      styles.summaryDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />

                  <Pressable
                    onPress={() => goToStep(3)}
                    style={({ pressed }) => [
                      styles.summaryRow,
                      pressed && { backgroundColor: colors.surfacePressed },
                    ]}
                  >
                    <CheckCircle2
                      size={18}
                      strokeWidth={2.1}
                      color={
                        newImages.length > 0 ? colors.success : colors.iconMuted
                      }
                    />
                    <View style={styles.flex}>
                      <Text
                        style={[
                          styles.summaryLabel,
                          { color: colors.textMuted },
                        ]}
                      >
                        PHOTOS
                      </Text>
                      <Text
                        style={[styles.summaryValue, { color: colors.text }]}
                      >
                        {newImages.length > 0
                          ? `${newImages.length} ${
                              newImages.length === 1 ? "photo" : "photos"
                            } ready`
                          : "No photos added (optional)"}
                      </Text>
                    </View>
                    <Text style={[styles.summaryEdit, { color: accentBg }]}>
                      {newImages.length > 0 ? "Manage" : "Add"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </Animated.View>

          {/* Step Navigation Bar */}
          <View style={styles.stepFooter}>
            {step > 1 ? (
              <ScalePressable
                onPress={handleBack}
                disabled={isPublishing}
                style={[
                  styles.backStepBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <ArrowLeft size={17} strokeWidth={2.2} color={colors.text} />
                <Text style={[styles.backStepText, { color: colors.text }]}>
                  Back
                </Text>
              </ScalePressable>
            ) : null}

            <View style={styles.flex}>
              {step < 4 ? (
                <ScalePressable
                  onPress={handleNext}
                  disabled={
                    (step === 1 && !canContinueStep1) ||
                    (step === 2 && !canContinueStep2)
                  }
                  style={[
                    styles.primaryStepBtn,
                    {
                      backgroundColor: accentBg,
                      opacity:
                        (step === 1 && !canContinueStep1) ||
                        (step === 2 && !canContinueStep2)
                          ? 0.36
                          : 1,
                    },
                  ]}
                >
                  <Text style={[styles.primaryStepText, { color: accentFg }]}>
                    {step === 3 && newImages.length === 0
                      ? "Skip for Now"
                      : "Continue"}
                  </Text>
                  <ArrowRight size={17} strokeWidth={2.2} color={accentFg} />
                </ScalePressable>
              ) : (
                <ScalePressable
                  onPress={handlePublish}
                  disabled={isPublishing}
                  style={[
                    styles.primaryStepBtn,
                    {
                      backgroundColor: accentBg,
                      opacity: isPublishing ? 0.6 : 1,
                    },
                  ]}
                >
                  <Send size={16} strokeWidth={2.2} color={accentFg} />
                  <Text style={[styles.primaryStepText, { color: accentFg }]}>
                    Publish Place
                  </Text>
                </ScalePressable>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ================= FULL-SCREEN MAP PICKER MODAL ================= */}
      <Modal
        visible={mapVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setMapVisible(false)}
      >
        <View style={[styles.mapModal, { backgroundColor: colors.background }]}>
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
                center: mapCenter,
                zoom: mapZoom,
              }}
            />

            {markerPosition ? (
              <Marker
                id="add-place-pin"
                lngLat={[markerPosition[1], markerPosition[0]]}
              >
                <View style={styles.mapPinWrap}>
                  <MapPin
                    size={40}
                    color={BRAND_BLUE}
                    fill="#FFFFFF"
                    strokeWidth={2.2}
                  />
                </View>
              </Marker>
            ) : null}
          </MapLibreMap>

          {/* Floating Map Search Header */}
          <View
            pointerEvents="box-none"
            style={[
              styles.mapTopOverlay,
              { top: Math.max(insets.top, 12) + 4 },
            ]}
          >
            <View
              style={[
                styles.mapSearchCard,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.mapSearchTopRow}>
                <Pressable
                  onPress={() => setMapVisible(false)}
                  hitSlop={8}
                  accessibilityLabel="Close map"
                  style={({ pressed }) => [
                    styles.mapIconBtn,
                    {
                      backgroundColor: pressed
                        ? colors.surfacePressed
                        : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <X size={18} strokeWidth={2.2} color={colors.text} />
                </Pressable>

                <View
                  style={[
                    styles.mapSearchInputBox,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Search size={16} strokeWidth={2} color={colors.iconMuted} />
                  <TextInput
                    value={mapSearchQuery}
                    onChangeText={setMapSearchQuery}
                    onSubmitEditing={handleMapSearch}
                    placeholder="Jump to city or area..."
                    placeholderTextColor={colors.textMuted}
                    returnKeyType="search"
                    style={[styles.mapSearchInput, { color: colors.text }]}
                  />
                  {mapSearching ? (
                    <ActivityIndicator size="small" color={accentBg} />
                  ) : mapSearchQuery.length > 0 ? (
                    <Pressable onPress={handleMapSearch} hitSlop={8}>
                      <ArrowRight
                        size={16}
                        strokeWidth={2.3}
                        color={accentBg}
                      />
                    </Pressable>
                  ) : null}
                </View>

                <Pressable
                  onPress={() => setShowCoordInputs((prev) => !prev)}
                  hitSlop={8}
                  accessibilityLabel="Toggle coordinates input"
                  style={({ pressed }) => [
                    styles.mapIconBtn,
                    {
                      backgroundColor: showCoordInputs
                        ? accentBg
                        : pressed
                          ? colors.surfacePressed
                          : colors.surface,
                      borderColor: showCoordInputs ? accentBg : colors.border,
                    },
                  ]}
                >
                  {showCoordInputs ? (
                    <ChevronUp size={18} color={accentFg} />
                  ) : (
                    <ChevronDown size={18} color={colors.icon} />
                  )}
                </Pressable>
              </View>

              {showCoordInputs ? (
                <View style={styles.coordBar}>
                  <TextInput
                    value={latitudeInput}
                    onChangeText={setLatitudeInput}
                    placeholder="Latitude"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numbers-and-punctuation"
                    style={[
                      styles.coordField,
                      {
                        backgroundColor: colors.surface,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />
                  <TextInput
                    value={longitudeInput}
                    onChangeText={setLongitudeInput}
                    placeholder="Longitude"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numbers-and-punctuation"
                    style={[
                      styles.coordField,
                      {
                        backgroundColor: colors.surface,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleApplyCoordinates}
                    style={[styles.coordGoBtn, { backgroundColor: accentBg }]}
                  >
                    <Text style={[styles.coordGoText, { color: accentFg }]}>
                      Go
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>

          {/* GPS Recenter FAB */}
          <Pressable
            onPress={centerMapOnGps}
            accessibilityLabel="Center on my location"
            style={({ pressed }) => [
              styles.gpsFab,
              {
                bottom: Math.max(insets.bottom, 14) + 162,
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <LocateFixed size={19} strokeWidth={2.1} color={colors.icon} />
          </Pressable>

          {/* Bottom Confirm Dock */}
          <View
            style={[
              styles.mapBottomWrap,
              { bottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <View
              style={[
                styles.mapBottomCard,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.mapAddressRow}>
                <View
                  style={[
                    styles.mapAddressIcon,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <MapPin size={18} strokeWidth={2.1} color={accentBg} />
                </View>

                <View style={styles.flex}>
                  <Text
                    style={[
                      styles.mapAddressLabel,
                      { color: colors.textMuted },
                    ]}
                  >
                    TAP MAP TO MOVE PIN
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.mapAddressText, { color: colors.text }]}
                  >
                    {reversingPin
                      ? "Identifying location..."
                      : mapPreviewAddress ||
                        "Tap anywhere on the map to drop a pin"}
                  </Text>
                </View>
              </View>

              <Pressable
                disabled={!markerPosition || reversingPin}
                onPress={confirmMapLocation}
                style={({ pressed }) => [
                  styles.mapConfirmBtn,
                  {
                    backgroundColor: accentBg,
                    opacity:
                      !markerPosition || reversingPin
                        ? 0.4
                        : pressed
                          ? 0.85
                          : 1,
                  },
                ]}
              >
                {reversingPin ? (
                  <ActivityIndicator size="small" color={accentFg} />
                ) : (
                  <Check size={18} strokeWidth={2.4} color={accentFg} />
                )}
                <Text style={[styles.mapConfirmText, { color: accentFg }]}>
                  Confirm This Location
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= PUBLISH PROGRESS & CELEBRATION MODAL ================= */}
      <Modal
        visible={publishStage !== "idle"}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (publishStage === "success") {
            handleFinishCelebration("profile");
          }
        }}
      >
        <View style={styles.publishBackdrop}>
          <View
            style={[
              styles.publishModalCard,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            {publishStage === "success" ? (
              <>
                <Animated.View
                  style={[
                    styles.successBadge,
                    {
                      backgroundColor: colors.successSubtle,
                      transform: [{ scale: successScale }],
                    },
                  ]}
                >
                  <CheckCircle2
                    size={36}
                    strokeWidth={2.2}
                    color={colors.success}
                  />
                </Animated.View>

                <Text style={[styles.publishTitle, { color: colors.text }]}>
                  Published to LocalLens
                </Text>
                <Text
                  style={[styles.publishSub, { color: colors.textSecondary }]}
                >
                  {publishedName
                    ? `"${publishedName}" is live and ready for locals to explore.`
                    : "Your place is now live on LocalLens."}
                </Text>

                <View style={styles.celebrationActions}>
                  {publishedSlug ? (
                    <ScalePressable
                      onPress={() => handleFinishCelebration("place")}
                      style={[
                        styles.celebrationPrimary,
                        { backgroundColor: accentBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.celebrationPrimaryText,
                          { color: accentFg },
                        ]}
                      >
                        View Place
                      </Text>
                    </ScalePressable>
                  ) : null}

                  <ScalePressable
                    onPress={() => handleFinishCelebration("profile")}
                    style={[
                      publishedSlug
                        ? styles.celebrationSecondary
                        : styles.celebrationPrimary,
                      publishedSlug
                        ? {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          }
                        : { backgroundColor: accentBg },
                    ]}
                  >
                    <Text
                      style={[
                        publishedSlug
                          ? styles.celebrationSecondaryText
                          : styles.celebrationPrimaryText,
                        { color: publishedSlug ? colors.text : accentFg },
                      ]}
                    >
                      Go to My Places
                    </Text>
                  </ScalePressable>

                  <Pressable
                    onPress={() => handleFinishCelebration("another")}
                    style={styles.addAnotherBtn}
                  >
                    <Text
                      style={[
                        styles.addAnotherText,
                        { color: colors.textMuted },
                      ]}
                    >
                      Add another place
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <View
                  style={[
                    styles.progressSpinnerWrap,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ActivityIndicator size="large" color={accentBg} />
                </View>
                <Text style={[styles.publishTitle, { color: colors.text }]}>
                  {publishStage === "uploading"
                    ? "Uploading photos..."
                    : "Publishing your place..."}
                </Text>
                <Text
                  style={[styles.publishSub, { color: colors.textSecondary }]}
                >
                  {publishStage === "uploading"
                    ? `Attaching ${newImages.length} ${
                        newImages.length === 1 ? "photo" : "photos"
                      } to your listing.`
                    : "Saving location, category, and details."}
                </Text>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.7,
  },
  pageStepHint: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "500",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scorePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scorePillText: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  resetIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperWrap: {
    gap: 8,
  },
  progressRail: {
    height: 5,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  progressActiveFill: {
    height: "100%",
    borderRadius: 3,
  },
  stepLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stepLabelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  stepperLabel: {
    fontSize: 11.5,
    letterSpacing: -0.1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 132,
  },
  stepIntro: {
    marginBottom: 22,
    gap: 4,
  },
  stepHeading: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  stepSubheading: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  stepBody: {
    gap: 20,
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
    fontWeight: "700",
  },
  selectedHint: {
    fontSize: 12,
    fontWeight: "700",
  },
  counter: {
    fontSize: 11.5,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  input: {
    minHeight: 50,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  descCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  textareaInner: {
    minHeight: 114,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
    lineHeight: 21,
  },
  descMeterTrack: {
    height: 3,
    width: "100%",
  },
  descMeterFill: {
    height: "100%",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  helperText: {
    fontSize: 12,
    fontWeight: "500",
  },
  vibeWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 2,
  },
  vibeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  vibeChipText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  inlineLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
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
  gridItemHalf: {
    width: "48.6%",
  },
  choiceTile: {
    width: "100%",
    minHeight: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  choiceText: {
    flex: 1,
    fontSize: 13.5,
  },
  priceTile: {
    width: "100%",
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceSymbol: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  priceLabel: {
    fontSize: 13,
  },
  locActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  locActionCard: {
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 5,
  },
  locActionTitle: {
    marginTop: 4,
    fontSize: 14.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  locActionSub: {
    fontSize: 11.5,
    fontWeight: "500",
  },
  searchBox: {
    height: 50,
    borderRadius: 15,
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
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  searchDropdown: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  searchResultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 13,
  },
  searchResultTitle: {
    fontSize: 13.5,
    fontWeight: "500",
    lineHeight: 19,
  },
  selectedLocCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  miniMapWrap: {
    width: "100%",
    height: 156,
    borderBottomWidth: StyleSheet.hairlineWidth,
    position: "relative",
  },
  adjustPinPill: {
    position: "absolute",
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.72)",
  },
  adjustPinText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  selectedLocBody: {
    padding: 15,
    gap: 8,
  },
  selectedLocHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectedLocBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  selectedLocEyebrow: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  editSmallPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  editSmallText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  selectedLocTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    lineHeight: 20,
  },
  selectedLocMeta: {
    fontSize: 13,
  },
  coordsBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 2,
  },
  coordsText: {
    fontSize: 11,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  manualGrid: {
    gap: 10,
    marginTop: 4,
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  manualField: {
    gap: 5,
  },
  manualLabel: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  manualInput: {
    height: 44,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  photoActionRow: {
    flexDirection: "row",
    gap: 10,
  },
  photoSourceBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  photoSourceText: {
    fontSize: 14,
    fontWeight: "700",
  },
  photoStageWrap: {
    gap: 12,
  },
  photoStage: {
    width: "100%",
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    position: "relative",
  },
  stageTopControls: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stagePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.65)",
  },
  stagePillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  stageTrashBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(220, 38, 38, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  stageBottomControls: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  coverTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  coverTagText: {
    fontSize: 11,
    fontWeight: "700",
  },
  makeCoverBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  makeCoverText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  reorderGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reorderBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(10, 10, 10, 0.68)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  reorderDisabled: {
    opacity: 0.35,
  },
  thumbStrip: {
    gap: 8,
  },
  thumbWrap: {
    width: 58,
    height: 58,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  thumbCoverBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: "rgba(10, 10, 10, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyDropzone: {
    height: 210,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  emptyDropIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyDropTitle: {
    fontSize: 15.5,
    fontWeight: "700",
  },
  emptyDropSub: {
    marginTop: 5,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: "center",
  },
  tipsCard: {
    padding: 13,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  tipsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tipsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  tipsTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  tipsBody: {
    fontSize: 12,
    lineHeight: 19,
  },
  previewCard: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  previewMedia: {
    width: "100%",
    position: "relative",
  },
  previewNoImg: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  previewNoImgText: {
    fontSize: 12.5,
    fontWeight: "500",
  },
  previewDotsRow: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  previewDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  previewDotActive: {
    width: 15,
    backgroundColor: "#FFFFFF",
  },
  previewCatPill: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.68)",
  },
  previewCatText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  previewRatingPill: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.68)",
  },
  previewRatingText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  previewContent: {
    padding: 15,
    gap: 7,
  },
  previewTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  previewName: {
    flex: 1,
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  previewPriceChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewPriceText: {
    fontSize: 11,
    fontWeight: "700",
  },
  previewLocRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  previewLocText: {
    flex: 1,
    fontSize: 12.5,
  },
  previewDesc: {
    marginTop: 2,
    fontSize: 13.5,
    lineHeight: 20,
  },
  summaryGroup: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  summaryValue: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "600",
  },
  summaryEdit: {
    fontSize: 13,
    fontWeight: "700",
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 44,
  },
  stepFooter: {
    marginTop: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backStepBtn: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  backStepText: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  primaryStepBtn: {
    height: 52,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryStepText: {
    fontSize: 15,
    fontWeight: "700",
  },
  // Full-Screen Map Picker Modal
  mapModal: {
    flex: 1,
  },
  mapPinWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  mapTopOverlay: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
  },
  mapSearchCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 8,
    gap: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  mapSearchTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mapIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  mapSearchInputBox: {
    flex: 1,
    height: 40,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mapSearchInput: {
    flex: 1,
    height: "100%",
    fontSize: 13.5,
    paddingVertical: 0,
  },
  coordBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  coordField: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    fontSize: 12.5,
    fontVariant: ["tabular-nums"],
  },
  coordGoBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  coordGoText: {
    fontSize: 13,
    fontWeight: "700",
  },
  gpsFab: {
    position: "absolute",
    right: 14,
    zIndex: 18,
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
  mapBottomWrap: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
  },
  mapBottomCard: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  mapAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  mapAddressIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  mapAddressLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  mapAddressText: {
    marginTop: 2,
    fontSize: 13.5,
    fontWeight: "600",
    lineHeight: 19,
  },
  mapConfirmBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  mapConfirmText: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  // Publish Celebration Modal
  publishBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.56)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  publishModalCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: "center",
  },
  progressSpinnerWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  successBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  publishTitle: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
    textAlign: "center",
  },
  publishSub: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  celebrationActions: {
    width: "100%",
    marginTop: 22,
    gap: 10,
  },
  celebrationPrimary: {
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  celebrationPrimaryText: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  celebrationSecondary: {
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  celebrationSecondaryText: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  addAnotherBtn: {
    paddingVertical: 8,
    alignItems: "center",
  },
  addAnotherText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
