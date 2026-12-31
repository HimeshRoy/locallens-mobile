import { Heart, X } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useMyFavorites } from "../../hooks/useMyFavorites";
import { favoriteApi } from "../../api/favorites.api";
import { useQueryClient } from "@tanstack/react-query";

export default function SavedTab() {
  const { data, isLoading } = useMyFavorites();
  const queryClient = useQueryClient();

  const favorites = data?.data ?? [];

  const handleRemove = async (placeId: string) => {
    try {
      await favoriteApi.remove(placeId);

      queryClient.invalidateQueries({
        queryKey: ["my-favorites"],
      });
    } catch (error: any) {
      console.log(
        "Remove Favorite Error:",
        error.response?.data ?? error.message,
      );
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" />
        <Text style={styles.loadingText}>
          Loading saved places...
        </Text>
      </View>
    );
  }

  if (!favorites.length) {
    return (
      <View style={styles.empty}>
        <Heart
          size={30}
          strokeWidth={1.5}
          color="#a1a1aa"
        />

        <Text style={styles.emptyTitle}>
          No saved places yet
        </Text>

        <Text style={styles.emptyText}>
          Places you save will appear here.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {favorites.map((favorite: any) => {
        const place = favorite.place;

        return (
          <View
            key={favorite.id}
            style={styles.card}
          >
            <Image
              source={{
                uri:
                  place?.coverImage ||
                  "https://placehold.co/400x400/e4e4e7/71717a?text=No+Image",
              }}
              style={styles.image}
            />

            <View style={styles.overlay} />

            <View style={styles.info}>
              <Text
                style={styles.placeName}
                numberOfLines={1}
              >
                {place?.name}
              </Text>

              {place?.city ? (
                <Text
                  style={styles.city}
                  numberOfLines={1}
                >
                  {place.city}
                  {place.state ? `, ${place.state}` : ""}
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={() => handleRemove(place.id)}
              style={styles.removeButton}
            >
              <X
                size={16}
                strokeWidth={2}
                color="#ffffff"
              />
            </Pressable>
          </View>
        );
      })}
    </View>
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

  city: {
    marginTop: 2,
    fontSize: 9,
    color: "#e4e4e7",
  },

  removeButton: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.55)",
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