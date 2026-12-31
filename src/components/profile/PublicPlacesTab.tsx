import { MapPin } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

interface PublicPlacesTabProps {
  profile: any;
}

export default function PublicPlacesTab({ profile }: PublicPlacesTabProps) {
  const router = useRouter();

  const places = profile?.places ?? [];

  if (!places.length) {
    return (
      <View style={styles.empty}>
        <MapPin size={30} strokeWidth={1.5} color="#a1a1aa" />

        <Text style={styles.emptyTitle}>No places added yet</Text>

        <Text style={styles.emptyText}>
          Places added by this user will appear here.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {places.map((place: any) => (
        <Pressable
          key={place.id}
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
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
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingTop: 6,
    paddingBottom: 120,
  },

  card: {
    width: "32%",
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
