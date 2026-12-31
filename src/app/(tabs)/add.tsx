import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from "react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import {
  Camera,
  Map,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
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
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { categoriesApi } from "../../api/categories.api";
import { locationApi } from "../../api/location.api";
import { placesApi } from "../../api/places.api";
import { placeImageApi } from "../../api/place-image.api";

type Step = 1 | 2 | 3 | 4;
type Category = { id: string; name: string; slug?: string };
type NewImage = { uri: string; name: string; type: string };
type SelectedLocation = {
  displayName: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
};

const steps = ["Basic Information", "Location", "Photos", "Review & Publish"];
const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function PhotoCarousel({
  images,
  index,
  onIndexChange,
  onRemove,
}: {
  images: { id: string; uri: string }[];
  index: number;
  onIndexChange: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  if (!images.length) return null;

  const previous = () =>
    onIndexChange(index === 0 ? images.length - 1 : index - 1);
  const next = () => onIndexChange(index === images.length - 1 ? 0 : index + 1);

  return (
    <View style={styles.carouselContainer}>
      <View style={styles.carouselImageWrapper}>
        <Image
          source={{ uri: images[index].uri }}
          style={styles.carouselImage}
          resizeMode="cover"
        />
        {images.length > 1 && (
          <>
            <Pressable
              style={[styles.carouselArrow, styles.carouselArrowLeft]}
              onPress={previous}
            >
              <ChevronLeft size={22} color="#ffffff" />
            </Pressable>
            <Pressable
              style={[styles.carouselArrow, styles.carouselArrowRight]}
              onPress={next}
            >
              <ChevronRight size={22} color="#ffffff" />
            </Pressable>
          </>
        )}
        <View style={styles.carouselCounter}>
          <Text style={styles.carouselCounterText}>
            {index + 1} / {images.length}
          </Text>
        </View>
        <Pressable
          style={styles.removePhotoButton}
          onPress={() => onRemove(index)}
        >
          <Trash2 size={18} color="#ffffff" />
        </Pressable>
      </View>
      {images.length > 1 && (
        <View style={styles.carouselDots}>
          {images.map((image, i) => (
            <Pressable
              key={image.id}
              onPress={() => onIndexChange(i)}
              style={[
                styles.carouselDot,
                i === index && styles.carouselDotActive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export default function AddPlaceScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [placeName, setPlaceName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [selectedLocation, setSelectedLocation] =
    useState<SelectedLocation | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);

  const [markerPosition, setMarkerPosition] = useState<[number, number] | null>(
    null,
  );

  const [mapCenter, setMapCenter] = useState<[number, number]>([
    78.9629, 20.5937,
  ]);

  const [mapZoom, setMapZoom] = useState(4);

  const [mapSearchQuery, setMapSearchQuery] = useState("");
  const [mapSearching, setMapSearching] = useState(false);

  const [latitudeInput, setLatitudeInput] = useState("");
  const [longitudeInput, setLongitudeInput] = useState("");

  const mapCameraRef = useRef<CameraRef>(null);
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.getAll,
  });

  const categories: Category[] = categoriesData?.data ?? categoriesData ?? [];
  const selectedCategory = categories.find(
    (category) => category.id === categoryId,
  );

  const canContinueStep1 =
    placeName.trim().length >= 3 &&
    !!categoryId &&
    description.trim().length >= 20;

  const canContinueStep2 = !!selectedLocation;

  const combinedImages = useMemo(
    () =>
      newImages.map((image, index) => ({
        id: `new-${index}-${image.uri}`,
        uri: image.uri,
      })),
    [newImages],
  );

  useEffect(() => {
    setPhotoIndex((current) =>
      combinedImages.length ? Math.min(current, combinedImages.length - 1) : 0,
    );
  }, [combinedImages.length]);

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
  };

  const handleSearchLocation = async () => {
    if (!searchQuery.trim()) return;
    try {
      setSearchingLocation(true);
      const response = await locationApi.search(searchQuery.trim());
      const results =
        response?.data?.items ?? response?.data ?? response?.items ?? [];
      setSearchResults(Array.isArray(results) ? results : []);
    } catch (error: any) {
      Alert.alert("Search Failed", "Unable to search for that location.");
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    try {
      setSearchingLocation(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please allow location access to use your current location.",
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
    } catch (error: any) {
      Alert.alert("Location Error", "Unable to get your current location.");
    } finally {
      setSearchingLocation(false);
    }
  };

  const openMap = async () => {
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

      setMapCenter(center);
      setMapZoom(15);

      setTimeout(() => {
        mapCameraRef.current?.flyTo({
          center,
          zoom: 15,
          duration: 700,
        });
      }, 100);

      return;
    }

    try {
      setSearchingLocation(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      const center: [number, number] = [longitude, latitude];

      setMarkerPosition([latitude, longitude]);
      setMapCenter(center);
      setMapZoom(15);

      setTimeout(() => {
        mapCameraRef.current?.flyTo({
          center,
          zoom: 15,
          duration: 800,
        });
      }, 100);
    } catch {
      setMarkerPosition(null);
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleMapSearch = async () => {
    if (!mapSearchQuery.trim()) return;

    try {
      setMapSearching(true);

      const response = await locationApi.search(mapSearchQuery.trim());

      const results =
        response?.data?.items ?? response?.data ?? response?.items ?? [];

      if (!Array.isArray(results) || !results.length) {
        Alert.alert(
          "Location Not Found",
          "No locations were found for this search.",
        );
        return;
      }

      const firstResult = results[0];

      const latitude = Number(firstResult.latitude ?? firstResult.lat);

      const longitude = Number(
        firstResult.longitude ?? firstResult.lon ?? firstResult.lng,
      );

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        Alert.alert(
          "Invalid Location",
          "The selected location does not have valid coordinates.",
        );
        return;
      }

      const center: [number, number] = [longitude, latitude];

      setMarkerPosition([latitude, longitude]);

      setMapCenter(center);
      setMapZoom(15);

      mapCameraRef.current?.flyTo({
        center,
        zoom: 15,
        duration: 800,
      });
    } catch {
      Alert.alert("Search Failed", "Unable to search for that location.");
    } finally {
      setMapSearching(false);
    }
  };

  const handleApplyCoordinates = () => {
    const latitude = Number(latitudeInput);
    const longitude = Number(longitudeInput);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      Alert.alert(
        "Invalid Coordinates",
        "Please enter valid latitude and longitude values.",
      );
      return;
    }

    const center: [number, number] = [longitude, latitude];

    setMarkerPosition([latitude, longitude]);

    setMapCenter(center);
    setMapZoom(15);

    mapCameraRef.current?.flyTo({
      center,
      zoom: 15,
      duration: 800,
    });
  };

  const handleMapPress = (event: any) => {
    const [longitude, latitude] = event.nativeEvent.lngLat;

    setMarkerPosition([latitude, longitude]);
  };

  const confirmMapLocation = async () => {
    if (!markerPosition) return;

    try {
      setSearchingLocation(true);

      const [latitude, longitude] = markerPosition;

      const response = await locationApi.reverse(latitude, longitude);

      const data = response?.data ?? response;

      selectLocation({
        displayName:
          data?.displayName ?? data?.display_name ?? "Pinned Location",
        city: data?.city ?? "Unknown City",
        state: data?.state ?? "Unknown State",
        country: data?.country ?? "Unknown Country",
        latitude,
        longitude,
      });

      setMapVisible(false);
    } catch {
      Alert.alert(
        "Location Error",
        "Failed to get the address for this location.",
      );
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleAddPhotos = async () => {
    const remainingSlots = MAX_IMAGES - newImages.length;
    if (remainingSlots <= 0) {
      Alert.alert(
        "Photo Limit Reached",
        `You can add a maximum of ${MAX_IMAGES} photos.`,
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

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
      quality: 0.9,
    });

    if (result.canceled || !result.assets.length) return;

    const validImages: NewImage[] = [];
    for (const asset of result.assets) {
      if (!asset.uri) continue;
      if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE) {
        Alert.alert(
          "Image Too Large",
          `${asset.fileName ?? "One selected image"} exceeds the 5 MB limit.`,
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
    if (validImages.length) {
      setNewImages((previous) => [...previous, ...validImages]);
      setPhotoIndex(0);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setNewImages((previous) => previous.filter((_, i) => i !== index));
  };

  const handleNext = () => {
    if (step === 1) {
      if (!canContinueStep1) {
        Alert.alert(
          "Incomplete Information",
          "Enter a place name, select a category, and write at least 20 characters in the description.",
        );
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!canContinueStep2) {
        Alert.alert(
          "Location Required",
          "Please select a location using search, current location, or the map.",
        );
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      setPhotoIndex(0);
      setStep(4);
    }
  };

  const handleBack = () => {
    if (step > 1) setStep((current) => (current - 1) as Step);
  };

  const handlePublish = async () => {
    if (!canContinueStep1 || !canContinueStep2) {
      Alert.alert(
        "Incomplete Information",
        "Please complete the required information before publishing.",
      );
      return;
    }

    try {
      setSaving(true);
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
      const slug = createdPlace?.slug;

      if (!placeId)
        throw new Error("Place was created but no place ID was returned.");

      if (newImages.length) {
        setUploadingImages(true);
        await placeImageApi.upload(placeId, newImages);
        setUploadingImages(false);
      }

      ToastAndroid.show("Place added successfully.", ToastAndroid.SHORT);

      router.replace("/(tabs)/profile?tab=places" as any);
    } catch (error: any) {
      setUploadingImages(false);
      Alert.alert(
        "Publish Failed",
        error.response?.data?.message ??
          error.message ??
          "Unable to publish this place.",
      );
    } finally {
      setSaving(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.formSection}>
      <Text style={styles.formTitle}>Basic Information</Text>

      <Text style={styles.formDescription}>Tell us about this place.</Text>

      <View style={styles.field}>
        <View style={styles.fieldHeader}>
          <Text style={styles.label}>Place Name</Text>
          <Text style={styles.counter}>{placeName.length}/100</Text>
        </View>

        <View style={styles.inputContainer}>
          <TextInput
            value={placeName}
            onChangeText={setPlaceName}
            placeholder="e.g. Blue Tokai Coffee Roasters"
            placeholderTextColor="#a1a1aa"
            maxLength={100}
            style={styles.input}
          />
        </View>

        <Text
          style={[
            styles.validationText,
            placeName.trim().length >= 3 && styles.validationSuccess,
          ]}
        >
          {placeName.trim().length >= 3
            ? "✓ Looks good"
            : "Minimum 3 characters"}
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Category</Text>

        {categoriesLoading ? (
          <View style={styles.inlineLoading}>
            <ActivityIndicator size="small" color="#2563eb" />

            <Text style={styles.inlineLoadingText}>Loading categories...</Text>
          </View>
        ) : (
          <View style={styles.categoryGrid}>
            {categories.map((category) => {
              const selected = category.id === categoryId;

              return (
                <Pressable
                  key={category.id}
                  onPress={() => setCategoryId(category.id)}
                  style={[
                    styles.categoryCard,
                    selected && styles.categoryCardSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      selected && styles.categoryTextSelected,
                    ]}
                  >
                    {category.name}
                  </Text>

                  {selected && (
                    <View style={styles.categoryCheck}>
                      <Check size={13} color="#ffffff" strokeWidth={2.5} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.field}>
        <View style={styles.fieldHeader}>
          <Text style={styles.label}>Description</Text>

          <Text style={styles.counter}>{description.length}/500</Text>
        </View>

        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Tell people what makes this place special..."
          placeholderTextColor="#a1a1aa"
          multiline
          maxLength={500}
          textAlignVertical="top"
          style={styles.descriptionInput}
        />

        <Text
          style={[
            styles.validationText,
            description.trim().length >= 20 && styles.validationSuccess,
          ]}
        >
          {description.trim().length >= 20
            ? "✓ Good description"
            : "Minimum 20 characters"}
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Price Range</Text>

        <View style={styles.priceGrid}>
          {[
            {
              label: "Budget",
              value: "BUDGET",
            },
            {
              label: "Moderate",
              value: "MODERATE",
            },
            {
              label: "Expensive",
              value: "EXPENSIVE",
            },
            {
              label: "Luxury",
              value: "LUXURY",
            },
          ].map((price) => {
            const selected = priceRange === price.value;

            return (
              <Pressable
                key={price.value}
                onPress={() => setPriceRange(price.value)}
                style={[styles.priceCard, selected && styles.priceCardSelected]}
              >
                <Text
                  style={[
                    styles.priceLabel,
                    selected && styles.priceLabelSelected,
                  ]}
                >
                  {price.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.navigationRow}>
        <View />

        <Pressable
          style={[
            styles.nextButton,
            !canContinueStep1 && styles.disabledButton,
          ]}
          onPress={handleNext}
          disabled={!canContinueStep1}
        >
          <Text style={styles.nextButtonText}>Next</Text>

          <ChevronRight size={18} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  );
  const renderStep2 = () => (
    <View style={styles.formSection}>
      <Text style={styles.formTitle}>Location</Text>

      <Text style={styles.formDescription}>
        Tell us where this place is located.
      </Text>

      {!mapVisible ? (
        <>
          <View style={styles.locationActions}>
            <Pressable
              style={styles.locationAction}
              onPress={handleUseCurrentLocation}
              disabled={searchingLocation}
            >
              {searchingLocation ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <LocateFixed size={18} color="#2563eb" />
              )}

              <Text style={styles.locationActionText}>
                {searchingLocation ? "Detecting..." : "Use Current Location"}
              </Text>
            </Pressable>

            <Pressable style={styles.locationAction} onPress={openMap}>
              <MapPin size={18} color="#2563eb" />

              <Text
                style={[
                  styles.locationActionText,
                  styles.locationActionTextSecondary,
                ]}
              >
                Pick on Map
              </Text>
            </Pressable>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Search Address</Text>

            <View style={styles.searchContainer}>
              <Search size={18} color="#71717a" />

              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearchLocation}
                placeholder="Search city, area or address..."
                placeholderTextColor="#a1a1aa"
                returnKeyType="search"
                style={styles.searchInput}
              />

              {searchingLocation && (
                <ActivityIndicator size="small" color="#2563eb" />
              )}
            </View>

            {searchResults.length > 0 && (
              <View style={styles.searchResults}>
                {searchResults.map((item, index) => (
                  <Pressable
                    key={`${item.displayName ?? item.display_name ?? index}-${index}`}
                    style={styles.searchResult}
                    onPress={() => selectLocation(item)}
                  >
                    <MapPin size={17} color="#71717a" />

                    <Text style={styles.searchResultText} numberOfLines={2}>
                      {item.displayName ??
                        item.display_name ??
                        item.address ??
                        "Location"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </>
      ) : (
        <View style={styles.mapPicker}>
          <View style={styles.mapJumpCard}>
            <Text style={styles.mapJumpTitle}>Jump to a specific area</Text>

            <View style={styles.mapSearchRow}>
              <View style={styles.mapSearchInputWrapper}>
                <TextInput
                  value={mapSearchQuery}
                  onChangeText={setMapSearchQuery}
                  onSubmitEditing={handleMapSearch}
                  placeholder="Search area..."
                  placeholderTextColor="#a1a1aa"
                  returnKeyType="search"
                  style={styles.mapSearchInput}
                />

                <Pressable
                  style={styles.mapSearchButton}
                  onPress={handleMapSearch}
                  disabled={mapSearching}
                >
                  {mapSearching ? (
                    <ActivityIndicator size="small" color="#2563eb" />
                  ) : (
                    <Text style={styles.mapSearchButtonText}>Search</Text>
                  )}
                </Pressable>
              </View>
            </View>

            <View style={styles.coordinateRow}>
              <TextInput
                value={latitudeInput}
                onChangeText={setLatitudeInput}
                placeholder="Lat"
                placeholderTextColor="#a1a1aa"
                keyboardType="numbers-and-punctuation"
                style={styles.coordinateInput}
              />

              <TextInput
                value={longitudeInput}
                onChangeText={setLongitudeInput}
                placeholder="Lng"
                placeholderTextColor="#a1a1aa"
                keyboardType="numbers-and-punctuation"
                style={styles.coordinateInput}
              />

              <Pressable
                style={styles.coordinateGoButton}
                onPress={handleApplyCoordinates}
              >
                <Text style={styles.coordinateGoText}>Go</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.mapInstruction}>
            Click anywhere on the map below to move the pin manually.
          </Text>

          <View style={styles.mapContainer}>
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
                  center: mapCenter,
                  zoom: mapZoom,
                }}
              />

              {markerPosition && (
                <Marker
                  id="selected-location"
                  lngLat={[markerPosition[1], markerPosition[0]]}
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
              )}
            </Map>

            <View style={styles.mapCurrentLocationButton}>
              <Pressable
                onPress={openMap}
                style={styles.mapCurrentLocationInner}
              >
                <LocateFixed size={19} color="#18181b" />
              </Pressable>
            </View>
          </View>

          <View style={styles.mapActions}>
            <Pressable
              style={styles.mapCancelButton}
              onPress={() => {
                setMapVisible(false);
                setMapSearchQuery("");
                setLatitudeInput("");
                setLongitudeInput("");
              }}
            >
              <Text style={styles.mapCancelText}>Cancel</Text>
            </Pressable>

            <Pressable
              style={[
                styles.confirmLocationButton,
                !markerPosition && styles.disabledButton,
              ]}
              onPress={confirmMapLocation}
              disabled={!markerPosition || searchingLocation}
            >
              {searchingLocation ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Check size={18} color="#ffffff" />
              )}

              <Text style={styles.confirmLocationText}>Confirm Location</Text>
            </Pressable>
          </View>
        </View>
      )}

      {selectedLocation && !mapVisible && (
        <View style={styles.selectedLocationCard}>
          <View style={styles.selectedLocationHeader}>
            <View style={styles.selectedLocationIcon}>
              <MapPin size={19} color="#2563eb" />
            </View>

            <View style={styles.selectedLocationContent}>
              <Text style={styles.selectedLocationTitle}>
                Selected Location
              </Text>

              {manualMode ? (
                <>
                  <TextInput
                    value={selectedLocation.displayName}
                    onChangeText={(value) =>
                      setSelectedLocation((current) =>
                        current
                          ? {
                              ...current,
                              displayName: value,
                            }
                          : current,
                      )
                    }
                    placeholder="Address"
                    placeholderTextColor="#a1a1aa"
                    style={styles.locationInput}
                  />

                  <View style={styles.manualLocationGrid}>
                    <View style={styles.manualLocationField}>
                      <Text style={styles.manualFieldLabel}>City</Text>

                      <TextInput
                        value={selectedLocation.city}
                        onChangeText={(value) =>
                          setSelectedLocation((current) =>
                            current
                              ? {
                                  ...current,
                                  city: value,
                                }
                              : current,
                          )
                        }
                        placeholder="City"
                        placeholderTextColor="#a1a1aa"
                        style={styles.locationInput}
                      />
                    </View>

                    <View style={styles.manualLocationField}>
                      <Text style={styles.manualFieldLabel}>State</Text>

                      <TextInput
                        value={selectedLocation.state}
                        onChangeText={(value) =>
                          setSelectedLocation((current) =>
                            current
                              ? {
                                  ...current,
                                  state: value,
                                }
                              : current,
                          )
                        }
                        placeholder="State"
                        placeholderTextColor="#a1a1aa"
                        style={styles.locationInput}
                      />
                    </View>
                  </View>

                  <Text style={styles.manualFieldLabel}>Country</Text>

                  <TextInput
                    value={selectedLocation.country}
                    onChangeText={(value) =>
                      setSelectedLocation((current) =>
                        current
                          ? {
                              ...current,
                              country: value,
                            }
                          : current,
                      )
                    }
                    placeholder="Country"
                    placeholderTextColor="#a1a1aa"
                    style={styles.locationInput}
                  />

                  <Text style={styles.coordinatesText}>
                    Coordinates: {selectedLocation.latitude.toFixed(6)},{" "}
                    {selectedLocation.longitude.toFixed(6)} (Locked to Map Pin)
                  </Text>
                </>
              ) : (
                <>
                  <Text
                    style={styles.selectedLocationAddress}
                    numberOfLines={3}
                  >
                    {selectedLocation.displayName}
                  </Text>

                  <Text style={styles.selectedLocationMeta}>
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
            </View>

            <Pressable
              style={styles.editLocationButton}
              onPress={() => setManualMode((current) => !current)}
            >
              <Pencil size={15} color="#2563eb" />

              <Text style={styles.editLocationText}>
                {manualMode ? "Done" : "Edit Manually"}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.navigationRow}>
        <Pressable style={styles.secondaryButton} onPress={handleBack}>
          <ChevronLeft size={18} color="#18181b" />

          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>

        <Pressable
          style={[
            styles.nextButton,
            (!canContinueStep2 || mapVisible) && styles.disabledButton,
          ]}
          onPress={handleNext}
          disabled={!canContinueStep2 || mapVisible}
        >
          <Text style={styles.nextButtonText}>Next</Text>

          <ChevronRight size={18} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.formSection}>
      <Text style={styles.formTitle}>Photos</Text>
      <Text style={styles.formDescription}>
        Add high-quality photos to help people discover this place.
      </Text>

      <View style={styles.photoSection}>
        <View style={styles.photoSectionHeader}>
          <View>
            <Text style={styles.sectionLabel}>Place Photos</Text>
            <Text style={styles.photoCountText}>
              {newImages.length} of {MAX_IMAGES} photos
            </Text>
          </View>
          <Pressable
            style={[
              styles.addPhotosButton,
              newImages.length >= MAX_IMAGES && styles.disabledAddPhotosButton,
            ]}
            disabled={newImages.length >= MAX_IMAGES}
            onPress={handleAddPhotos}
          >
            <ImagePlus
              size={17}
              color={newImages.length >= MAX_IMAGES ? "#a1a1aa" : "#2563eb"}
            />
            <Text
              style={[
                styles.addPhotosButtonText,
                newImages.length >= MAX_IMAGES &&
                  styles.disabledAddPhotosButtonText,
              ]}
            >
              Add Photos
            </Text>
          </Pressable>
        </View>

        {combinedImages.length > 0 ? (
          <PhotoCarousel
            images={combinedImages}
            index={photoIndex}
            onIndexChange={setPhotoIndex}
            onRemove={handleRemovePhoto}
          />
        ) : (
          <View style={styles.emptyPhotos}>
            <ImagePlus size={38} color="#a1a1aa" />
            <Text style={styles.emptyPhotosTitle}>No photos added</Text>
            <Text style={styles.emptyPhotosText}>
              Add photos that clearly show the place and help visitors know what
              to expect.
            </Text>
            <Pressable
              style={styles.emptyAddPhotosButton}
              onPress={handleAddPhotos}
            >
              <ImagePlus size={18} color="#ffffff" />
              <Text style={styles.emptyAddPhotosText}>Add Photos</Text>
            </Pressable>
          </View>
        )}

        {newImages.length < MAX_IMAGES && combinedImages.length > 0 && (
          <Pressable style={styles.uploadPhotosCard} onPress={handleAddPhotos}>
            <View style={styles.uploadIconContainer}>
              <ImagePlus size={22} color="#2563eb" />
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
          <ImagePlus size={18} color="#2563eb" />
          <Text style={styles.photoInfoText}>
            You can add up to {MAX_IMAGES} photos. Photos will be uploaded when
            you publish the place.
          </Text>
        </View>
      </View>

      <View style={styles.navigationRow}>
        <Pressable style={styles.secondaryButton} onPress={handleBack}>
          <ChevronLeft size={18} color="#18181b" />
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>
        <Pressable style={styles.nextButton} onPress={handleNext}>
          <Text style={styles.nextButtonText}>Next</Text>
          <ChevronRight size={18} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.formSection}>
      <Text style={styles.formTitle}>Review & Publish</Text>
      <Text style={styles.formDescription}>
        Review your information before publishing the place.
      </Text>

      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <Text style={styles.reviewCardTitle}>Basic Information</Text>
          <Pressable style={styles.reviewEditButton} onPress={() => setStep(1)}>
            <Pencil size={15} color="#2563eb" />
            <Text style={styles.reviewEditButtonText}>Edit</Text>
          </Pressable>
        </View>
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
        <View style={styles.reviewRowColumn}>
          <Text style={styles.reviewLabel}>Description</Text>
          <Text style={styles.reviewDescription}>{description}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Price Range</Text>
          <Text style={styles.reviewValue}>
            {priceRange || "Not specified"}
          </Text>
        </View>
      </View>

      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <Text style={styles.reviewCardTitle}>Location</Text>
          <Pressable style={styles.reviewEditButton} onPress={() => setStep(2)}>
            <Pencil size={15} color="#2563eb" />
            <Text style={styles.reviewEditButtonText}>Edit</Text>
          </Pressable>
        </View>
        <Text style={styles.reviewLocation}>
          {selectedLocation?.displayName || "Location not selected"}
        </Text>
        <Text style={styles.reviewLocationDetails}>
          {[
            selectedLocation?.city,
            selectedLocation?.state,
            selectedLocation?.country,
          ]
            .filter(Boolean)
            .join(", ")}
        </Text>
      </View>

      <View style={styles.reviewCard}>
        <View style={styles.reviewPhotoHeader}>
          <View>
            <Text style={styles.reviewCardTitle}>Photos</Text>
            <Text style={styles.reviewPhotoCount}>
              {newImages.length} of {MAX_IMAGES} photos
            </Text>
          </View>
          <Pressable
            style={styles.reviewEditButton}
            onPress={() => {
              setPhotoIndex(0);
              setStep(3);
            }}
          >
            <Pencil size={15} color="#2563eb" />
            <Text style={styles.reviewEditButtonText}>Edit</Text>
          </Pressable>
        </View>
        {combinedImages.length > 0 ? (
          <PhotoCarousel
            images={combinedImages}
            index={photoIndex}
            onIndexChange={setPhotoIndex}
            onRemove={handleRemovePhoto}
          />
        ) : (
          <View style={styles.reviewEmptyPhotos}>
            <ImagePlus size={27} color="#a1a1aa" />
            <Text style={styles.reviewEmptyPhotosText}>No photos selected</Text>
          </View>
        )}
      </View>

      <View style={styles.publishInfo}>
        <Check size={18} color="#2563eb" />
        <Text style={styles.publishInfoText}>
          By publishing, you confirm that the information provided is accurate
          and appropriate for LocalLens.
        </Text>
      </View>

      <View style={styles.navigationRow}>
        <Pressable
          style={styles.secondaryButton}
          onPress={handleBack}
          disabled={saving || uploadingImages}
        >
          <ChevronLeft size={18} color="#18181b" />
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>
        <Pressable
          style={[
            styles.publishButton,
            (saving || uploadingImages) && styles.disabledButton,
          ]}
          onPress={handlePublish}
          disabled={saving || uploadingImages}
        >
          {saving || uploadingImages ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Save size={18} color="#ffffff" />
          )}
          <Text style={styles.publishButtonText}>
            {uploadingImages
              ? "Uploading Photos..."
              : saving
                ? "Publishing..."
                : "Publish Place"}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Add Place</Text>
          <Text style={styles.subtitle}>
            Share a place with the LocalLens community.
          </Text>

          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.stepNumber}>
                Step {step} of {steps.length}
              </Text>
              <Text style={styles.stepName}>{steps[step - 1]}</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(step / steps.length) * 100}%` },
                ]}
              />
            </View>
            <View style={styles.stepsRow}>
              {steps.map((label, index) => {
                const number = index + 1;
                const active = number === step;
                const completed = number < step;
                return (
                  <View key={label} style={styles.stepItem}>
                    <View
                      style={[
                        styles.stepCircle,
                        (active || completed) && styles.stepCircleActive,
                      ]}
                    >
                      {completed ? (
                        <Check size={14} color="#ffffff" />
                      ) : (
                        <Text
                          style={[
                            styles.stepCircleText,
                            active && styles.stepCircleTextActive,
                          ]}
                        >
                          {number}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        active && styles.stepLabelActive,
                      ]}
                      numberOfLines={2}
                    >
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  keyboard: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 125,
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    color: "#71717a",
  },

  progressSection: {
    marginTop: 26,
  },

  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  stepNumber: {
    fontSize: 11,
    fontWeight: "600",
    color: "#71717a",
  },

  stepName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563eb",
  },

  progressTrack: {
    height: 5,
    marginTop: 10,
    overflow: "hidden",
    borderRadius: 3,
    backgroundColor: "#e4e4e7",
  },

  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: "#2563eb",
  },

  stepsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },

  stepItem: {
    width: "24%",
    alignItems: "center",
  },

  stepCircle: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 15,
    backgroundColor: "#ffffff",
  },

  stepCircleActive: {
    borderColor: "#2563eb",
    backgroundColor: "#2563eb",
  },

  stepCircleText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#71717a",
  },

  stepCircleTextActive: {
    color: "#ffffff",
  },

  stepLabel: {
    marginTop: 7,
    fontSize: 9,
    lineHeight: 13,
    textAlign: "center",
    color: "#a1a1aa",
  },

  stepLabelActive: {
    fontWeight: "700",
    color: "#2563eb",
  },

  formSection: {
    marginTop: 28,
  },

  formTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  formDescription: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    color: "#71717a",
  },

  field: {
    marginTop: 24,
  },

  fieldHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
  },

  counter: {
    fontSize: 10,
    color: "#a1a1aa",
  },

  inputContainer: {
    marginTop: 9,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#fafafa",
  },

  input: {
    minHeight: 52,
    paddingHorizontal: 15,
    fontSize: 13,
    color: "#18181b",
  },

  validationText: {
    marginTop: 6,
    fontSize: 10,
    color: "#71717a",
  },

  validationSuccess: {
    color: "#16a34a",
  },

  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    marginTop: 10,
  },

  categoryCard: {
    width: "48.5%",
    minHeight: 52,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#ffffff",
    position: "relative",
  },

  categoryCardSelected: {
    borderColor: "#2563eb",
    backgroundColor: "#eff6ff",
  },

  categoryText: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    color: "#3f3f46",
  },

  categoryTextSelected: {
    color: "#2563eb",
  },

  categoryCheck: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },

  inlineLoading: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 8,
  },

  inlineLoadingText: {
    fontSize: 11,
    color: "#71717a",
  },

  descriptionInput: {
    minHeight: 120,
    marginTop: 9,
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    fontSize: 13,
    lineHeight: 19,
    color: "#18181b",
    backgroundColor: "#fafafa",
  },

  priceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    marginTop: 10,
  },

  priceCard: {
    width: "48.5%",
    minHeight: 52,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#ffffff",
  },

  priceCardSelected: {
    borderColor: "#2563eb",
    backgroundColor: "#eff6ff",
  },

  priceLabel: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    color: "#3f3f46",
  },

  priceLabelSelected: {
    color: "#2563eb",
  },

  navigationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 28,
    paddingBottom: 20,
  },

  nextButton: {
    minHeight: 44,
    paddingHorizontal: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 11,
    backgroundColor: "#2563eb",
  },

  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 11,
    backgroundColor: "#ffffff",
  },

  secondaryButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#18181b",
  },

  nextButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#ffffff",
  },

  disabledButton: {
    opacity: 0.5,
  },

  locationActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },

  locationAction: {
    flex: 1,
    minHeight: 54,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 12,
    backgroundColor: "#eff6ff",
  },

  locationActionText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#2563eb",
  },

  searchContainer: {
    minHeight: 48,
    marginTop: 9,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 11,
    backgroundColor: "#ffffff",
  },

  searchInput: {
    flex: 1,
    minHeight: 46,
    fontSize: 12,
    color: "#18181b",
  },

  searchResults: {
    marginTop: 7,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },

  searchResult: {
    minHeight: 50,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f5",
  },

  searchResultText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: "#3f3f46",
  },

  selectedLocationCard: {
    marginTop: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 14,
    backgroundColor: "#eff6ff",
  },

  selectedLocationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  selectedLocationIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#ffffff",
  },

  selectedLocationContent: {
    flex: 1,
    marginLeft: 10,
  },

  selectedLocationTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#18181b",
  },

  selectedLocationAddress: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 16,
    color: "#3f3f46",
  },

  selectedLocationMeta: {
    marginTop: 4,
    fontSize: 10,
    color: "#71717a",
  },

  editLocationButton: {
    minHeight: 32,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },

  editLocationText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#2563eb",
  },

  locationInput: {
    minHeight: 46,
    marginTop: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 10,
    fontSize: 12,
    color: "#18181b",
    backgroundColor: "#ffffff",
  },

  twoColumn: {
    flexDirection: "row",
    gap: 10,
  },

  coordinatesText: {
    marginTop: 12,
    fontSize: 10,
    lineHeight: 16,
    color: "#71717a",
  },

  manualLocationGrid: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },

  manualLocationField: {
    flex: 1,
  },

  manualFieldLabel: {
    marginBottom: 6,
    fontSize: 10,
    fontWeight: "600",
    color: "#71717a",
  },

  halfInput: {
    flex: 1,
    minHeight: 46,
    marginTop: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 10,
    fontSize: 12,
    color: "#18181b",
    backgroundColor: "#ffffff",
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

  carouselImageWrapper: {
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

  carouselArrow: {
    position: "absolute",
    top: "50%",
    width: 38,
    height: 38,
    marginTop: -19,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "rgba(24,24,27,0.72)",
  },

  carouselArrowLeft: {
    left: 12,
  },

  carouselArrowRight: {
    right: 12,
  },

  carouselCounter: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "rgba(24,24,27,0.72)",
  },

  carouselCounterText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#ffffff",
  },

  mapPicker: {
    marginTop: 24,
  },

  mapJumpCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    backgroundColor: "#fafafa",
  },

  mapJumpTitle: {
    marginBottom: 11,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: "#71717a",
  },

  mapSearchRow: {
    width: "100%",
  },

  mapSearchInputWrapper: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  mapSearchInput: {
    flex: 1,
    height: 46,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    fontSize: 12,
    color: "#18181b",
  },

  mapSearchButton: {
    minWidth: 82,
    height: 46,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#dbeafe",
  },

  mapSearchButtonText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#2563eb",
  },

  coordinateRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },

  coordinateInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    fontSize: 12,
    color: "#18181b",
  },

  coordinateGoButton: {
    minWidth: 58,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#e4e4e7",
  },

  coordinateGoText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#3f3f46",
  },

  mapInstruction: {
    marginTop: 13,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "500",
    color: "#52525b",
  },

  mapContainer: {
    height: 400,
    marginTop: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    backgroundColor: "#f4f4f5",
  },

  map: {
    flex: 1,
  },

  mapMarker: {
    alignItems: "center",
    justifyContent: "center",
  },

  mapCurrentLocationButton: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 4,
  },

  mapCurrentLocationInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  mapActions: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },

  mapCancelButton: {
    minHeight: 44,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },

  mapCancelText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3f3f46",
  },

  confirmLocationButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 12,
    backgroundColor: "#2563eb",
  },

  confirmLocationText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#ffffff",
  },

  locationActionTextSecondary: {
    color: "#2563eb",
  },

  removePhotoButton: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "rgba(220,38,38,0.9)",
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
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 48,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 18,
    backgroundColor: "#fafafa",
  },

  emptyPhotosTitle: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  emptyPhotosText: {
    maxWidth: 280,
    marginTop: 6,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
    color: "#71717a",
  },

  emptyAddPhotosButton: {
    marginTop: 16,
    minHeight: 42,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 11,
    backgroundColor: "#2563eb",
  },

  emptyAddPhotosText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#ffffff",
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

  reviewCard: {
    marginTop: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 15,
    backgroundColor: "#ffffff",
  },

  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  reviewCardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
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

  reviewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 20,
    marginTop: 14,
  },

  reviewRowColumn: {
    marginTop: 14,
  },

  reviewLabel: {
    fontSize: 10,
    color: "#71717a",
  },

  reviewValue: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    textAlign: "right",
    color: "#18181b",
  },

  reviewDescription: {
    marginTop: 6,
    fontSize: 11,
    lineHeight: 17,
    color: "#3f3f46",
  },

  reviewLocation: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    color: "#18181b",
  },

  reviewLocationDetails: {
    marginTop: 4,
    fontSize: 10,
    color: "#71717a",
  },

  reviewPhotoHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  reviewPhotoCount: {
    marginTop: 4,
    fontSize: 10,
    color: "#71717a",
  },

  reviewEmptyPhotos: {
    minHeight: 130,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#fafafa",
  },

  reviewEmptyPhotosText: {
    marginTop: 8,
    fontSize: 11,
    color: "#71717a",
  },

  publishInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginTop: 16,
    padding: 13,
    borderRadius: 13,
    backgroundColor: "#eff6ff",
  },

  publishInfoText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 16,
    color: "#52525b",
  },

  publishButton: {
    minHeight: 44,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 11,
    backgroundColor: "#2563eb",
  },

  publishButtonText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },

  mapModal: {
    flex: 1,
    marginTop: 55,
    overflow: "hidden",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: "#ffffff",
  },

  mapHeader: {
    minHeight: 72,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  mapTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#18181b",
  },

  mapSubtitle: {
    marginTop: 3,
    fontSize: 10,
    color: "#71717a",
  },

  mapCloseButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "#f4f4f5",
  },

  mapMarkerHint: {
    position: "absolute",
    top: 90,
    left: 16,
    right: 16,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.94)",
  },

  mapMarkerHintText: {
    flex: 1,
    fontSize: 10,
    color: "#52525b",
  },
});
