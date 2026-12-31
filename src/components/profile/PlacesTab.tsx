import { Edit3, MapPin, MoreVertical, Trash2 } from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";

import { useMyPlaces } from "../../hooks/useMyPlaces";
import { placesApi } from "../../api/places.api";

export default function PlacesTab() {
  const router = useRouter();

  const { data, isLoading, refetch } = useMyPlaces(true);

  const places = data?.data ?? [];

  const [selectedPlace, setSelectedPlace] = useState<any>(null);

  const [menuPosition, setMenuPosition] = useState({
    x: 0,
    y: 0,
  });

  const [deleting, setDeleting] = useState(false);

  const closeMenu = () => {
    if (deleting) {
      return;
    }

    setSelectedPlace(null);
  };

  const handleEdit = () => {
    if (!selectedPlace) {
      return;
    }

    const placeId = selectedPlace.id;

    setSelectedPlace(null);

    router.push(`/places/${placeId}/edit` as any);
  };

  const handleDelete = () => {
    if (!selectedPlace || deleting) {
      return;
    }

    const place = selectedPlace;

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
        <ActivityIndicator size="small" />

        <Text style={styles.loadingText}>Loading places...</Text>
      </View>
    );
  }

  if (!places.length) {
    return (
      <View style={styles.empty}>
        <MapPin size={30} strokeWidth={1.5} color="#a1a1aa" />

        <Text style={styles.emptyTitle}>No places added yet</Text>

        <Text style={styles.emptyText}>Places you add will appear here.</Text>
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
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.push(`/places/${place.slug}` as any)}
          >
            <Image
              source={{
                uri:
                  place.coverImage ||
                  "https://placehold.co/400x400/e4e4e7/71717a?text=No+Image",
              }}
              style={styles.image}
            />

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
              onPress={(event) => {
                event.stopPropagation();

                event.currentTarget.measureInWindow((x, y, width, height) => {
                  const menuWidth = 190;
                  const screenWidth = 400;

                  let menuX = x + width - menuWidth;

                  if (menuX < 8) {
                    menuX = 8;
                  }

                  if (menuX + menuWidth > screenWidth - 8) {
                    menuX = screenWidth - menuWidth - 8;
                  }

                  setMenuPosition({
                    x: menuX,
                    y: y + height + 6,
                  });

                  setSelectedPlace(place);
                });
              }}
            >
              <MoreVertical size={18} strokeWidth={2} color="#ffffff" />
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
              },
            ]}
          >
            <Text style={styles.menuTitle} numberOfLines={1}>
              {selectedPlace?.name}
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.menuItemPressed,
              ]}
              onPress={handleEdit}
            >
              <Edit3 size={18} strokeWidth={1.8} color="#18181b" />

              <Text style={styles.menuItemText}>Edit Place</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.menuItemPressed,
              ]}
              onPress={handleDelete}
              disabled={deleting}
            >
              <Trash2 size={18} strokeWidth={1.8} color="#dc2626" />

              <Text style={[styles.menuItemText, styles.deleteText]}>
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
    gap: 4,
    paddingTop: 6,
    paddingBottom: 120,
  },

  card: {
    width: "32.4%",
    aspectRatio: 1,
    overflow: "hidden",
    borderRadius: 14,
    backgroundColor: "#f4f4f5",
  },

  cardPressed: {
    opacity: 0.8,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  info: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
  },

  placeName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  location: {
    marginTop: 2,
    fontSize: 9,
    color: "#e4e4e7",
  },

  menuButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  modalRoot: {
    flex: 1,
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.12)",
  },

  menu: {
    position: "absolute",
    width: 190,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: "#ffffff",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },

  menuTitle: {
    paddingHorizontal: 15,
    paddingTop: 9,
    paddingBottom: 9,
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },

  menuItemPressed: {
    backgroundColor: "#f4f4f5",
  },

  menuItemText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#18181b",
  },

  deleteText: {
    color: "#dc2626",
  },

  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },

  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: "#71717a",
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingVertical: 60,
  },

  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "600",
    color: "#18181b",
  },

  emptyText: {
    marginTop: 5,
    fontSize: 13,
    color: "#71717a",
    textAlign: "center",
  },
});
