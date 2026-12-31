import { Folder } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { useMyCollections } from "../../hooks/useMyCollections";

export default function CollectionsTab() {
  const router = useRouter();

  const { data, isLoading } = useMyCollections();

  const collections = data?.data ?? [];

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" />

        <Text style={styles.loadingText}>Loading collections...</Text>
      </View>
    );
  }

  if (!collections.length) {
    return (
      <View style={styles.empty}>
        <Folder size={30} strokeWidth={1.5} color="#a1a1aa" />

        <Text style={styles.emptyTitle}>No collections yet</Text>

        <Text style={styles.emptyText}>Your collections will appear here.</Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {collections.map((collection: any) => (
        <Pressable
          key={collection.id}
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          onPress={() => router.push(`/collections/${collection.id}` as any)}
        >
          <Image
            source={{
              uri:
                collection.coverImage ||
                "https://placehold.co/400x400/e4e4e7/71717a?text=Collection",
            }}
            style={styles.image}
          />

          <View style={styles.overlay} />

          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {collection.emoji ? `${collection.emoji} ` : ""}
              {collection.name}
            </Text>

            <Text style={styles.count}>
              {collection.placesCount ?? 0} places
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

  name: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  count: {
    marginTop: 2,
    fontSize: 9,
    fontWeight: "500",
    color: "#e4e4e7",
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
