import { useRouter } from "expo-router";
import { Folder } from "lucide-react-native";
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
import { useMyCollections } from "../../hooks/useMyCollections";

const GAP = 2;

export default function CollectionsTab() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();

  const { data, isLoading } = useMyCollections();
  const collections = data?.data ?? [];

  const tileSize = Math.floor((width - GAP * 2) / 3);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={colors.textMuted} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading collections...
        </Text>
      </View>
    );
  }

  if (!collections.length) {
    return (
      <View style={styles.empty}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Folder size={24} strokeWidth={1.6} color={colors.iconMuted} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No collections yet
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          Organize your favorite spots into collections.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {collections.map((collection: any) => (
        <Pressable
          key={collection.id}
          style={({ pressed }) => [
            styles.card,
            {
              width: tileSize,
              height: tileSize,
              backgroundColor: colors.surface,
            },
            pressed && styles.cardPressed,
          ]}
          onPress={() => router.push(`/collections/${collection.id}` as any)}
        >
          {collection.coverImage ? (
            <Image
              source={{ uri: collection.coverImage }}
              style={styles.image}
            />
          ) : (
            <View style={styles.fallbackCover}>
              <Folder size={26} strokeWidth={1.6} color={colors.iconMuted} />
            </View>
          )}

          <View style={styles.overlay} />

          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {collection.emoji ? `${collection.emoji} ` : ""}
              {collection.name}
            </Text>
            <Text style={styles.count}>
              {collection.placesCount ?? 0}{" "}
              {(collection.placesCount ?? 0) === 1 ? "place" : "places"}
            </Text>
          </View>
        </Pressable>
      ))}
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
  name: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  count: {
    marginTop: 1,
    fontSize: 10,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.82)",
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
