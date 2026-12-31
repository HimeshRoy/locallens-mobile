import { StyleSheet, Text, View } from "react-native";
import { MapPin } from "lucide-react-native";

import SearchResultCard from "../search/SearchResultCard";

interface AIRecommendedPlacesProps {
  places: any[];
}

const AIRecommendedPlaces = ({
  places,
}: AIRecommendedPlacesProps) => {
  if (!places || places.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <MapPin
            size={17}
            color="#2563eb"
          />
        </View>

        <View>
          <Text style={styles.title}>
            Recommended Places
          </Text>

          <Text style={styles.subtitle}>
            Places picked for your request
          </Text>
        </View>
      </View>

      <View style={styles.list}>
        {places.map((place) => (
          <SearchResultCard
            key={place.id}
            place={place}
          />
        ))}
      </View>
    </View>
  );
};

export default AIRecommendedPlaces;

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },

  iconContainer: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 17,
  },

  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#27272a",
  },

  subtitle: {
    marginTop: 2,
    fontSize: 12,
    color: "#71717a",
  },

  list: {
    gap: 10,
  },
});