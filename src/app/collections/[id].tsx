import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Compass,
  Folder,
  Globe2,
  Lock,
  MapPin,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Share2,
  Star,
  Trash2,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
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

import { useAppTheme } from "@/hooks/use-theme";
import { useCollection } from "@/hooks/useCollection";
import { useDeleteCollection } from "@/hooks/useDeleteCollection";
import { useRemovePlaceFromCollection } from "@/hooks/useRemovePlaceFromCollection";
import { useAuthStore } from "@/store/auth.store";

const BRAND_BLUE = "#1D4ED8";
const STAR_YELLOW = "#F59E0B";
const GRID_GAP = 12;

export default function CollectionDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useAppTheme();
  const { user } = useAuthStore();

  const { id } = useLocalSearchParams<{ id: string }>();
  const collectionId = Array.isArray(id) ? id[0] : id;

  const { data, isLoading, isError, refetch } = useCollection(collectionId);
  const removePlace = useRemovePlaceFromCollection();
  const deleteCollection = useDeleteCollection();

  const [menuVisible, setMenuVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const collection = data?.data;
  const places = Array.isArray(collection?.places) ? collection.places : [];

  const isOwner = useMemo(() => {
    if (!collection || !user?.id) return true;
    const ownerId = collection.userId ?? collection.user?.id;
    return ownerId ? ownerId === user.id : true;
  }, [collection, user?.id]);

  const coverImages = useMemo(() => {
    const fromPlaces = places
      .map((item: any) => item?.place?.coverImage)
      .filter(Boolean) as string[];
    if (fromPlaces.length > 0) return fromPlaces.slice(0, 3);
    if (collection?.coverImage) return [collection.coverImage as string];
    return [];
  }, [places, collection?.coverImage]);

  const cardWidth = Math.floor((width - 32 - GRID_GAP) / 2);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    try {
      setRefreshing(true);
      await refetch?.();
    } finally {
      setRefreshing(false);
    }
  };

  const handlePlacePress = (slug?: string) => {
    if (!slug) return;
    router.push(`/places/${slug}` as any);
  };

  const handleShare = async () => {
    setMenuVisible(false);
    if (!collection) return;
    const url = `https://locallensai.in/collections/${collectionId}`;

    try {
      await Share.share({
        title: `${collection.name} on LocalLens`,
        message: `Check out "${collection.name}" on LocalLens.\n${url}`,
        url,
      });
    } catch (error: any) {
      if (error?.message !== "User did not share") {
        console.log("Share Error:", error);
      }
    }
  };

  const handleRemovePlace = (placeId: string, placeName: string) => {
    Alert.alert("Remove Place", `Remove "${placeName}" from this collection?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          removePlace.mutate({ collectionId, placeId });
        },
      },
    ]);
  };

  const handleEditCollection = () => {
    setMenuVisible(false);
    router.push(`/collections/${collectionId}/edit` as any);
  };

  const handleDeleteCollection = () => {
    setMenuVisible(false);

    Alert.alert(
      "Delete Collection",
      `Delete "${collection?.name}"? All saved links inside this collection will be removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteCollection.mutate(collectionId, {
              onSuccess: () => {
                router.replace("/(tabs)/profile" as any);
              },
              onError: (error: any) => {
                const message =
                  error?.response?.data?.message ||
                  "Unable to delete collection. Please try again.";
                Alert.alert("Delete Failed", message);
              },
            });
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Collection
          </Text>
          <View style={styles.topSpacer} />
        </View>

        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading collection...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !collection) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Collection
          </Text>
          <View style={styles.topSpacer} />
        </View>

        <View style={styles.center}>
          <View
            style={[
              styles.stateIconCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Folder size={26} strokeWidth={1.7} color={colors.iconMuted} />
          </View>
          <Text style={[styles.stateTitle, { color: colors.text }]}>
            Collection not found
          </Text>
          <Text style={[styles.stateSubtitle, { color: colors.textSecondary }]}>
            This collection may have been deleted or is private.
          </Text>

          <View style={styles.stateActions}>
            <Pressable
              onPress={() => refetch?.()}
              style={({ pressed }) => [
                styles.primaryPill,
                { backgroundColor: accentBg, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <RefreshCw size={15} strokeWidth={2.2} color={accentFg} />
              <Text style={[styles.primaryPillText, { color: accentFg }]}>
                Try Again
              </Text>
            </Pressable>

            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [
                styles.secondaryPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryPillText, { color: colors.text }]}>
                Go Back
              </Text>
            </Pressable>
          </View>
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
          onPress={handleBack}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text
          numberOfLines={1}
          style={[styles.topTitle, { color: colors.text }]}
        >
          Collection
        </Text>

        <View style={styles.topRight}>
          {!collection.isPrivate ? (
            <Pressable
              onPress={handleShare}
              hitSlop={10}
              accessibilityLabel="Share collection"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Share2 size={17} strokeWidth={2} color={colors.icon} />
            </Pressable>
          ) : null}

          {isOwner ? (
            <Pressable
              onPress={() => setMenuVisible(true)}
              hitSlop={10}
              accessibilityLabel="Collection options"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <MoreHorizontal size={19} strokeWidth={2.2} color={colors.icon} />
            </Pressable>
          ) : (
            <View style={styles.topSpacer} />
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
            colors={[accentBg]}
            progressBackgroundColor={colors.surfaceElevated}
          />
        }
      >
        {/* Collection Hero Card */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Dynamic Cover Mosaic */}
          {coverImages.length > 0 ? (
            <View
              style={[
                styles.collageWrap,
                {
                  backgroundColor: colors.background,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              {coverImages.length === 1 ? (
                <Image
                  source={{ uri: coverImages[0] }}
                  style={styles.collageFull}
                />
              ) : coverImages.length === 2 ? (
                <View style={styles.collageRow}>
                  <Image
                    source={{ uri: coverImages[0] }}
                    style={styles.collageHalf}
                  />
                  <Image
                    source={{ uri: coverImages[1] }}
                    style={styles.collageHalf}
                  />
                </View>
              ) : (
                <View style={styles.collageRow}>
                  <Image
                    source={{ uri: coverImages[0] }}
                    style={styles.collagePrimary}
                  />
                  <View style={styles.collageStack}>
                    <Image
                      source={{ uri: coverImages[1] }}
                      style={styles.collageQuarter}
                    />
                    <Image
                      source={{ uri: coverImages[2] }}
                      style={styles.collageQuarter}
                    />
                  </View>
                </View>
              )}
            </View>
          ) : null}

          <View style={styles.heroBody}>
            <View style={styles.heroTitleRow}>
              {coverImages.length === 0 ? (
                <View
                  style={[
                    styles.emblemBox,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Folder size={22} strokeWidth={1.9} color={accentBg} />
                </View>
              ) : null}

              <View style={styles.flex}>
                <Text style={[styles.collectionName, { color: colors.text }]}>
                  {collection.emoji ? `${collection.emoji} ` : ""}
                  {collection.name}
                </Text>

                {collection.description ? (
                  <Text
                    style={[
                      styles.description,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {collection.description}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Metadata Pills */}
            <View style={styles.metaPills}>
              <View
                style={[
                  styles.metaChip,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                {collection.isPrivate ? (
                  <Lock size={12} strokeWidth={2.1} color={colors.textMuted} />
                ) : (
                  <Globe2
                    size={12}
                    strokeWidth={2.1}
                    color={colors.textMuted}
                  />
                )}
                <Text
                  style={[styles.metaChipText, { color: colors.textSecondary }]}
                >
                  {collection.isPrivate ? "Private" : "Public"}
                </Text>
              </View>

              <View
                style={[
                  styles.metaChip,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <MapPin size={12} strokeWidth={2.1} color={colors.textMuted} />
                <Text
                  style={[styles.metaChipText, { color: colors.textSecondary }]}
                >
                  {places.length} {places.length === 1 ? "place" : "places"}
                </Text>
              </View>

              {isOwner ? (
                <Pressable
                  onPress={handleEditCollection}
                  style={({ pressed }) => [
                    styles.metaChip,
                    {
                      backgroundColor: pressed
                        ? colors.surfacePressed
                        : colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Pencil size={11} strokeWidth={2.2} color={accentBg} />
                  <Text style={[styles.metaChipText, { color: accentBg }]}>
                    Edit
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        {/* Places Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            SAVED PLACES
          </Text>
          <Text style={[styles.sectionCount, { color: colors.textMuted }]}>
            {places.length}
          </Text>
        </View>

        {places.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.stateIconCircle,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <Compass size={24} strokeWidth={1.7} color={colors.iconMuted} />
            </View>
            <Text style={[styles.stateTitle, { color: colors.text }]}>
              No places yet
            </Text>
            <Text
              style={[styles.stateSubtitle, { color: colors.textSecondary }]}
            >
              Bookmark spots from the feed or search to build this collection.
            </Text>

            <Pressable
              onPress={() => router.replace("/(tabs)/search" as any)}
              style={({ pressed }) => [
                styles.primaryPill,
                {
                  marginTop: 18,
                  backgroundColor: accentBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[styles.primaryPillText, { color: accentFg }]}>
                Explore Places
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.grid}>
            {places.map((item: any) => {
              const place = item?.place;
              if (!place) return null;

              const rating = Number(place.averageRating ?? 0);
              const isRemoving =
                removePlace.isPending &&
                removePlace.variables?.placeId === place.id;
              const loc = [place.city, place.state].filter(Boolean).join(", ");

              return (
                <Pressable
                  key={item.id ?? place.id}
                  onPress={() => handlePlacePress(place.slug)}
                  style={({ pressed }) => [
                    styles.placeCard,
                    {
                      width: cardWidth,
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.imageBox,
                      { backgroundColor: colors.background },
                    ]}
                  >
                    {place.coverImage ? (
                      <Image
                        source={{ uri: place.coverImage }}
                        style={styles.placeImage}
                      />
                    ) : (
                      <View style={styles.imageFallback}>
                        <MapPin
                          size={24}
                          strokeWidth={1.6}
                          color={colors.iconMuted}
                        />
                      </View>
                    )}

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

                    {isOwner ? (
                      <Pressable
                        onPress={(event) => {
                          event.stopPropagation();
                          handleRemovePlace(place.id, place.name);
                        }}
                        disabled={isRemoving}
                        hitSlop={6}
                        accessibilityLabel={`Remove ${place.name}`}
                        style={styles.removeBtn}
                      >
                        {isRemoving ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <X size={14} strokeWidth={2.4} color="#FFFFFF" />
                        )}
                      </Pressable>
                    ) : null}
                  </View>

                  <View style={styles.cardBody}>
                    <Text
                      numberOfLines={1}
                      style={[styles.placeName, { color: colors.text }]}
                    >
                      {place.name}
                    </Text>

                    {loc ? (
                      <View style={styles.locRow}>
                        <MapPin
                          size={11}
                          strokeWidth={2}
                          color={colors.textMuted}
                        />
                        <Text
                          numberOfLines={1}
                          style={[styles.placeLoc, { color: colors.textMuted }]}
                        >
                          {loc}
                        </Text>
                      </View>
                    ) : null}

                    {place.category?.name ? (
                      <View
                        style={[
                          styles.catPill,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.catPillText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {place.category.name}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Sheet */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.sheetRoot}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setMenuVisible(false)}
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

            <Text
              numberOfLines={1}
              style={[styles.sheetTitle, { color: colors.text }]}
            >
              {collection.name}
            </Text>

            <View
              style={[
                styles.sheetGroup,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                onPress={handleEditCollection}
                style={({ pressed }) => [
                  styles.sheetRow,
                  pressed && { backgroundColor: colors.surfacePressed },
                ]}
              >
                <View
                  style={[
                    styles.sheetIcon,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Pencil size={17} strokeWidth={2} color={colors.icon} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.sheetRowTitle, { color: colors.text }]}>
                    Edit Collection
                  </Text>
                  <Text
                    style={[styles.sheetRowSub, { color: colors.textMuted }]}
                  >
                    Update name, description, or privacy
                  </Text>
                </View>
              </Pressable>

              {!collection.isPrivate ? (
                <>
                  <View
                    style={[
                      styles.sheetDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />
                  <Pressable
                    onPress={handleShare}
                    style={({ pressed }) => [
                      styles.sheetRow,
                      pressed && { backgroundColor: colors.surfacePressed },
                    ]}
                  >
                    <View
                      style={[
                        styles.sheetIcon,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Share2 size={17} strokeWidth={2} color={colors.icon} />
                    </View>
                    <View style={styles.flex}>
                      <Text
                        style={[styles.sheetRowTitle, { color: colors.text }]}
                      >
                        Share Collection
                      </Text>
                      <Text
                        style={[
                          styles.sheetRowSub,
                          { color: colors.textMuted },
                        ]}
                      >
                        Send a link to this curated list
                      </Text>
                    </View>
                  </Pressable>
                </>
              ) : null}

              <View
                style={[
                  styles.sheetDivider,
                  { backgroundColor: colors.border },
                ]}
              />

              <Pressable
                onPress={handleDeleteCollection}
                disabled={deleteCollection.isPending}
                style={({ pressed }) => [
                  styles.sheetRow,
                  pressed && { backgroundColor: colors.dangerSubtle },
                ]}
              >
                <View
                  style={[
                    styles.sheetIcon,
                    {
                      backgroundColor: colors.dangerSubtle,
                      borderColor: "transparent",
                    },
                  ]}
                >
                  <Trash2 size={17} strokeWidth={2} color={colors.danger} />
                </View>
                <View style={styles.flex}>
                  <Text
                    style={[styles.sheetRowTitle, { color: colors.danger }]}
                  >
                    {deleteCollection.isPending
                      ? "Deleting..."
                      : "Delete Collection"}
                  </Text>
                  <Text
                    style={[styles.sheetRowSub, { color: colors.textMuted }]}
                  >
                    Permanently remove this collection
                  </Text>
                </View>
              </Pressable>
            </View>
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
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    marginHorizontal: 10,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  topRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  topSpacer: {
    width: 36,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  collageWrap: {
    width: "100%",
    height: 176,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  collageFull: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  collageRow: {
    flex: 1,
    flexDirection: "row",
    gap: 2,
  },
  collageHalf: {
    flex: 1,
    height: "100%",
    resizeMode: "cover",
  },
  collagePrimary: {
    flex: 1.45,
    height: "100%",
    resizeMode: "cover",
  },
  collageStack: {
    flex: 1,
    gap: 2,
  },
  collageQuarter: {
    flex: 1,
    width: "100%",
    resizeMode: "cover",
  },
  heroBody: {
    padding: 16,
    gap: 14,
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  emblemBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  collectionName: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  description: {
    marginTop: 5,
    fontSize: 13.5,
    lineHeight: 20,
  },
  metaPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  sectionHeader: {
    marginTop: 24,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
  },
  placeCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  imageBox: {
    width: "100%",
    aspectRatio: 1.05,
    position: "relative",
  },
  placeImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingBadge: {
    position: "absolute",
    left: 8,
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
  removeBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(10, 10, 10, 0.62)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    padding: 11,
    gap: 5,
  },
  placeName: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  placeLoc: {
    flex: 1,
    fontSize: 11.5,
  },
  catPill: {
    alignSelf: "flex-start",
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  catPillText: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  emptyCard: {
    alignItems: "center",
    paddingHorizontal: 28,
    paddingVertical: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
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
  stateIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  stateTitle: {
    fontSize: 17.5,
    fontWeight: "700",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  stateSubtitle: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  stateActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 20,
  },
  primaryPill: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  primaryPillText: {
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryPill: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryPillText: {
    fontSize: 14,
    fontWeight: "600",
  },
  sheetRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  sheet: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.2,
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  sheetGroup: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  sheetIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetRowTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  sheetRowSub: {
    marginTop: 2,
    fontSize: 12,
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 64,
  },
});
