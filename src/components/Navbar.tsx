import { useState } from "react";
import { useRouter } from "expo-router";
import { ChevronDown, LocateFixed, Map, MapPin } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";


interface NavbarProps {
  city?: string;
  loading?: boolean;
  refreshLocation?: () => Promise<void>;
}

export default function Navbar({
  city,
  loading = false,
  refreshLocation,
}: NavbarProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleRefreshLocation = async () => {
    if (!refreshLocation) return;

    await refreshLocation();
    setIsOpen(false);
  };

  return (
    <View style={styles.header}>
      <View style={styles.headerContent}>
        <Text style={styles.logo}>LocalLens</Text>

        <View style={styles.locationContainer}>
          <Pressable
            onPress={() => setIsOpen((prev) => !prev)}
            style={styles.locationButton}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#18181b" />
            ) : (
              <Text style={styles.city} numberOfLines={1}>
                {city || "Unknown"}
              </Text>
            )}

            <ChevronDown
              size={18}
              strokeWidth={2}
              color="#18181b"
              style={[styles.chevron, isOpen && styles.chevronOpen]}
            />
          </Pressable>

          {isOpen && (
            <>
              <Pressable
                style={styles.backdrop}
                onPress={() => setIsOpen(false)}
              />

              <View style={styles.dropdown}>
                <View style={styles.locationInfo}>
                  <View style={styles.locationIcon}>
                    <MapPin size={16} color="#18181b" strokeWidth={1.8} />
                  </View>

                  <View style={styles.locationText}>
                    <Text style={styles.locationLabel}>Your Location</Text>

                    <Text style={styles.locationCity} numberOfLines={1}>
                      {city || "Unknown"}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <Pressable
                  onPress={handleRefreshLocation}
                  style={styles.menuItem}
                >
                  <LocateFixed size={18} color="#18181b" strokeWidth={1.6} />

                  <Text style={styles.menuText}>Use Current Location</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setIsOpen(false);
                    router.push("/map");
                  }}
                  style={styles.menuItem}
                >
                  <Map size={18} color="#18181b" strokeWidth={1.6} />

                  <Text style={styles.menuText}>Explore Map</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 55,
    backgroundColor: "#ffffff",
    zIndex: 50,
    elevation: 0,
  },

  headerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },

  logo: {
  fontFamily: "sans-serif-medium",
  fontSize: 24,
  fontWeight: "600",
  letterSpacing: -0.5,
  color: "#2563eb",
},

  locationContainer: {
    position: "relative",
    zIndex: 100,
  },

  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },

  city: {
    maxWidth: 150,
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  chevron: {
    marginLeft: 2,
  },

  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },

  backdrop: {
    position: "absolute",
    top: 34,
    right: -500,
    bottom: -1000,
    left: -500,
    zIndex: 1,
  },

  dropdown: {
    position: "absolute",
    top: 34,
    right: 0,
    width: 260,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 10,
    zIndex: 2,
  },

  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
  },

  locationIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  locationText: {
    flex: 1,
    marginLeft: 10,
  },

  locationLabel: {
    fontSize: 12,
    color: "#71717a",
  },

  locationCity: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  divider: {
    height: 1,
    marginVertical: 12,
    backgroundColor: "#f4f4f5",
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },

  menuText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#18181b",
  },
});