import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Heart, MapPin, X } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";
import { favoriteApi } from "../../api/favorites.api";
import { useMyFavorites } from "../../hooks/useMyFavorites";

const GAP = 2;

export default function SavedTab() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const { data, isLoading } = useMyFavorites();
  const queryClient = useQueryClient();

  const favorites = data?.data ?? [];
  const tileSize = Math.floor((width - GAP * 2) / 3);

  const handleRemove = async (placeId: string) => {
    try {
      await favoriteApi.remove(placeId);
      queryClient.invalidateQueries({ queryKey: ["my-favorites"] });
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
        <ActivityIndicator size="small" color={colors.textMuted} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading saved places...
        </Text>
      </View>
    );
  }

  if (!favorites.length) {
    return (
      <View style={styles.empty}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Heart size={24} strokeWidth={1.6} color={colors.iconMuted} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No saved places yet
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Places you like or save will appear here.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {favorites.map((favorite: any) => {
        const place = favorite.place;

        return (
          <Pressable
            key={favorite.id}
            onPress={() => {
              if (place?.slug) {
                router.push(`/places/${place.slug}` as any);
              }
            }}
            style={({ pressed }) => [
              styles.card,
              {
                width: tileSize,
                height: tileSize,
                backgroundColor: colors.surface,
              },
              pressed && styles.cardPressed,
            ]}
          >
            {place?.coverImage ? (
              <Image source={{ uri: place.coverImage }} style={styles.image} />
            ) : (
              <View style={styles.fallbackCover}>
                <MapPin size={24} strokeWidth={1.6} color={colors.iconMuted} />
              </View>
            )}

            <View style={styles.overlay} />

            <View style={styles.info}>
              <Text style={styles.placeName} numberOfLines={1}>
                {place?.name}
              </Text>
              {place?.city ? (
                <Text style={styles.city} numberOfLines={1}>
                  {place.city}
                  {place.state ? `, ${place.state}` : ""}
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                if (place?.id) handleRemove(place.id);
              }}
              hitSlop={6}
              accessibilityLabel="Remove from saved"
              style={styles.removeButton}
            >
              <X size={14} strokeWidth={2.2} color="#FFFFFF" />
            </Pressable>
          </Pressable>
        );
      })}
    </View>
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
  city: {
    marginTop: 1,
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.82)",
  },
  removeButton: {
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