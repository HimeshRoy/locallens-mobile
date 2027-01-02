import { useRouter } from "expo-router";
import { MapPin } from "lucide-react-native";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const GAP = 2;

interface PublicPlacesTabProps {
  profile: any;
}

export default function PublicPlacesTab({ profile }: PublicPlacesTabProps) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();

  const places = profile?.places ?? [];
  const tileSize = Math.floor((width - GAP * 2) / 3);

  if (!places.length) {
    return (
      <View style={styles.empty}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <MapPin size={24} strokeWidth={1.6} color={colors.iconMuted} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No places added yet
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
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
          style={({ pressed }) => [
            styles.card,
            {
              width: tileSize,
              height: tileSize,
              backgroundColor: colors.surface,
            },
            pressed && styles.cardPressed,
          ]}
          onPress={() => router.push(`/places/${place.slug}` as any)}
        >
          {place.coverImage ? (
            <Image source={{ uri: place.coverImage }} style={styles.image} />
          ) : (
            <View style={styles.fallbackCover}>
              <MapPin size={24} strokeWidth={1.6} color={colors.iconMuted} />
            </View>
          )}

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
  location: {
    marginTop: 1,
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.82)",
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
