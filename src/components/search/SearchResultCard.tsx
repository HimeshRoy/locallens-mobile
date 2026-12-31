import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { MapPin, Star, Verified } from "lucide-react-native";
import { useRouter } from "expo-router";

interface SearchResultCardProps {
  place: any;
}

const SearchResultCard = ({ place }: SearchResultCardProps) => {
  const router = useRouter();

  const handlePress = () => {
    router.push(`/places/${place.slug}` as any);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <Image
        source={{
          uri:
            place.coverImage ??
            "https://placehold.co/120x120?text=No+Image",
        }}
        style={styles.image}
      />

      <View style={styles.content}>
        <View style={styles.nameRow}>
          <Text
            style={styles.name}
            numberOfLines={1}
          >
            {place.name}
          </Text>

          {place.isVerified && (
            <Verified
              size={18}
              color="#ffffff"
              fill="#10b981"
            />
          )}
        </View>

        <View style={styles.locationRow}>
          <MapPin size={15} color="#71717a" />

          <Text
            style={styles.location}
            numberOfLines={1}
          >
            {place.city}, {place.state}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.category}>
            {place.category?.icon ? (
              <Text style={styles.categoryIcon}>
                {place.category.icon}
              </Text>
            ) : null}

            <Text
              style={styles.categoryText}
              numberOfLines={1}
            >
              {place.category?.name ?? "Place"}
            </Text>
          </View>

          <View style={styles.rating}>
            <Star
              size={15}
              color="#facc15"
              fill="#facc15"
            />

            <Text style={styles.ratingText}>
              {place.averageRating
                ? Number(place.averageRating).toFixed(1)
                : "New"}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

export default SearchResultCard;

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
    marginBottom: 10,
    marginTop:10,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 18,
  },

  pressed: {
    opacity: 0.75,
  },

  image: {
    width: 88,
    height: 88,
    borderRadius: 14,
    backgroundColor: "#f4f4f5",
  },

  content: {
    flex: 1,
    minWidth: 0,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  name: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    color: "#18181b",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },

  location: {
    flex: 1,
    fontSize: 13,
    color: "#71717a",
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 9,
  },

  category: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: "#f4f4f5",
    borderRadius: 999,
  },

  categoryIcon: {
    fontSize: 13,
  },

  categoryText: {
    maxWidth: 100,
    fontSize: 12,
    color: "#3f3f46",
  },

  rating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  ratingText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#3f3f46",
  },
});