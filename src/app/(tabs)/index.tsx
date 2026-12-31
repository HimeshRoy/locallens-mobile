import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { feedApi } from "../../api/feed.api";
import { locationApi } from "../../api/location.api";
import FeedCard from "../../components/FeedCard";
import { getCurrentLocation } from "../../services/location";

function FeedSkeleton() {
  return (
    <View style={styles.skeletonContainer}>
      <View style={styles.skeletonImage} />

      <View style={styles.skeletonContent}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonLine} />
        <View style={styles.skeletonLineShort} />
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [city, setCity] = useState("");

  const loadFeed = useCallback(
    async (initialLoad = false) => {
      try {
        if (initialLoad && places.length === 0) {
          setLoading(true);
        }

        setError("");

        const location = await getCurrentLocation();

        try {
          const locationResponse = await locationApi.reverse(
            location.latitude,
            location.longitude,
          );

          setCity(
            locationResponse.data?.city ??
              locationResponse.data?.displayName ??
              "Unknown",
          );
        } catch (locationError: any) {
          console.log(
            "Reverse Location Error:",
            locationError.response?.data ??
              locationError.message,
          );

          if (!city) {
            setCity("Unknown");
          }
        }

        const response = await feedApi.getFeed(
          location.latitude,
          location.longitude,
        );

        setPlaces(response.data?.items ?? []);
      } catch (error: any) {
        console.log(
          "Feed Error:",
          error.response?.data ?? error.message,
        );

        if (places.length === 0) {
          setError("Unable to load your local feed.");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [city, places.length],
  );

  useEffect(() => {
    loadFeed(true);
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    await loadFeed(false);
  };

  if (loading && places.length === 0) {
    return (
      <View style={styles.screen}>
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(item) => item.toString()}
          renderItem={() => <FeedSkeleton />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
        />
      </View>
    );
  }

  if (error && places.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  if (!places.length) {
    return (
      <View style={styles.screen}>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>
            Nothing nearby yet
          </Text>

          <Text style={styles.emptyText}>
            We couldn't find any places near your location.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={places}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <FeedCard place={item} />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  list: {
    paddingBottom: 100,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  errorText: {
    fontSize: 15,
    color: "#dc2626",
    textAlign: "center",
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#18181b",
  },

  emptyText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: "#71717a",
    textAlign: "center",
  },

  skeletonContainer: {
    width: "100%",
    paddingBottom: 24,
  },

  skeletonImage: {
    width: "100%",
    height: 360,
    backgroundColor: "#e4e4e7",
  },

  skeletonContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },

  skeletonTitle: {
    width: "55%",
    height: 18,
    borderRadius: 6,
    backgroundColor: "#e4e4e7",
    marginBottom: 12,
  },

  skeletonLine: {
    width: "90%",
    height: 14,
    borderRadius: 6,
    backgroundColor: "#e4e4e7",
    marginBottom: 8,
  },

  skeletonLineShort: {
    width: "65%",
    height: 14,
    borderRadius: 6,
    backgroundColor: "#e4e4e7",
  },
});