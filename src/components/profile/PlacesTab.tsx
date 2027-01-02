import { useRouter } from "expo-router";
import { Edit3, MapPin, MoreVertical, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";
import { placesApi } from "../../api/places.api";
import { useMyPlaces } from "../../hooks/useMyPlaces";

const GAP = 2;
const MENU_WIDTH = 196;

export default function PlacesTab() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();

  const { data, isLoading, refetch } = useMyPlaces(true);
  const places = data?.data ?? [];

  const [selectedPlace, setSelectedPlace] = useState<any>(null);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [deleting, setDeleting] = useState(false);

  const tileSize = Math.floor((screenWidth - GAP * 2) / 3);

  const closeMenu = () => {
    if (deleting) return;
    setSelectedPlace(null);
  };

  const handleEdit = () => {
    if (!selectedPlace) return;
    const placeId = selectedPlace.id;
    setSelectedPlace(null);
    router.push(`/places/${placeId}/edit` as any);
  };

  const handleDelete = () => {
    if (!selectedPlace || deleting) return;
    const place = selectedPlace;

    Alert.alert(
      "Delete Place",
      `Are you sure you want to delete "${place.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeleting(true);
              await placesApi.remove(place.id);
              setSelectedPlace(null);
              await refetch();
            } catch (error: any) {
              console.log(
                "Delete Place Error:",
                error.response?.data ?? error.message,
              );
              Alert.alert(
                "Delete Failed",
                error.response?.data?.message ?? "Unable to delete this place.",
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={colors.textMuted} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading places...
        </Text>
      </View>
    );
  }

  if (!places.length) {
    return (
      <View style={styles.empty}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <MapPin size={24} strokeWidth={1.6} color={colors.iconMuted} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No places added yet
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Places you contribute will appear here.
        </Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.grid}>
        {places.map((place: any) => (
          <Pressable
            key={place.id}
            style={({ pressed }) => [
              styles.card,
              {
                width: tileSize,
                height: tileSize,
                backgroundColor: colors.surface,
              },
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.push(`/places/${place.slug}` as any)}
          >
            {place.coverImage ? (
              <Image source={{ uri: place.coverImage }} style={styles.image} />
            ) : (
              <View style={styles.fallbackCover}>
                <MapPin size={24} strokeWidth={1.6} color={colors.iconMuted} />
              </View>
            )}

            <View style={styles.overlay} />

            <View style={styles.info}>
              <Text style={styles.placeName} numberOfLines={1}>
                {place.name}
              </Text>
              {place.city ? (
                <Text style={styles.location} numberOfLines={1}>
                  {place.city}
                  {place.state ? `, ${place.state}` : ""}
                </Text>
              ) : null}
            </View>

            <Pressable
              style={styles.menuButton}
              hitSlop={6}
              accessibilityLabel="Place options"
              onPress={(event) => {
                event.stopPropagation();

                event.currentTarget.measureInWindow((x, y, width, height) => {
                  let menuX = x + width - MENU_WIDTH;
                  if (menuX < 10) menuX = 10;
                  if (menuX + MENU_WIDTH > screenWidth - 10) {
                    menuX = screenWidth - MENU_WIDTH - 10;
                  }

                  setMenuPosition({ x: menuX, y: y + height + 6 });
                  setSelectedPlace(place);
                });
              }}
            >
              <MoreVertical size={15} strokeWidth={2.2} color="#FFFFFF" />
            </Pressable>
          </Pressable>
        ))}
      </View>

      <Modal
        visible={!!selectedPlace}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={closeMenu} />

          <View
            style={[
              styles.menu,
              {
                left: menuPosition.x,
                top: menuPosition.y,
                backgroundColor: isDark
                  ? colors.surface
                  : colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.menuTitle,
                { color: colors.text, borderBottomColor: colors.border },
              ]}
              numberOfLines={1}
            >
              {selectedPlace?.name}
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && { backgroundColor: colors.surfacePressed },
              ]}
              onPress={handleEdit}
            >
              <Edit3 size={17} strokeWidth={1.9} color={colors.icon} />
              <Text style={[styles.menuItemText, { color: colors.text }]}>
                Edit Place
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && { backgroundColor: colors.surfacePressed },
              ]}
              onPress={handleDelete}
              disabled={deleting}
            >
              <Trash2 size={17} strokeWidth={1.9} color={colors.danger} />
              <Text style={[styles.menuItemText, { color: colors.danger }]}>
                {deleting ? "Deleting..." : "Delete Place"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
    paddingTop: GAP,
    paddingBottom: 32,
  },
  card: {
    overflow: "hidden",
    position: "relative",
  },
  cardPressed: {
    opacity: 0.82,
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  fallbackCover: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 18,
  },
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "56%",
    backgroundColor: "rgba(0, 0, 0, 0.48)",
  },
  info: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
  },
  placeName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  location: {
    marginTop: 1,
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.82)",
  },
  menuButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  modalRoot: {
    flex: 1,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  menu: {
    position: "absolute",
    width: MENU_WIDTH,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  menuTitle: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    fontWeight: "700",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: "600",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 44,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 56,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: "700",
  },
  emptyText: {
    marginTop: 5,
    fontSize: 13,
    textAlign: "center",
  },
});
