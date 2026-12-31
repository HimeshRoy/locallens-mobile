import { BadgeCheck, MapPin, Settings, Share2 } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View, Share } from "react-native";
import { useRouter } from "expo-router";
interface ProfileHeaderProps {
  profile: any;
  onSettings?: () => void;
  onShare?: () => void;
}

export default function ProfileHeader({
  profile,
  onSettings,
  onShare,
}: ProfileHeaderProps) {
  const router = useRouter();
  const isOfficial = profile.fullName?.trim().toLowerCase() === "locallens";

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out my LocalLens profile: https://locallensai.in/users/${profile.username}`,
      });
    } catch (error) {
      console.log("Share Error:", error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.avatarContainer}>
          <Image
            source={{
              uri:
                profile.avatar ||
                "https://placehold.co/200x200/e4e4e7/71717a?text=User",
            }}
            style={styles.avatar}
          />
        </View>

        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text style={styles.fullName} numberOfLines={1}>
              {profile.fullName}
            </Text>

            {(isOfficial || profile.isVerified) && (
              <BadgeCheck size={19} strokeWidth={2} color="#2563eb" />
            )}
          </View>

          <Text style={styles.username} numberOfLines={1}>
            @{profile.username}
          </Text>

          {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

          {(profile.city || profile.country) && (
            <View style={styles.locationRow}>
              <MapPin size={14} strokeWidth={1.8} color="#71717a" />

              <Text style={styles.location} numberOfLines={1}>
                {[profile.city, profile.country].filter(Boolean).join(", ")}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push("/profile/edit" as any)}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryButtonText}>Edit Profile</Text>
        </Pressable>

        <Pressable onPress={onShare ?? handleShare} style={styles.iconButton}>
          <Share2 size={19} strokeWidth={1.8} color="#18181b" />
        </Pressable>

        <Pressable
          onPress={
            onSettings ?? (() => router.push("/profile/settings" as any))
          }
          style={styles.iconButton}
        >
          <Settings size={19} strokeWidth={1.8} color="#18181b" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
    backgroundColor: "#ffffff",
  },

  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  avatarContainer: {
    marginRight: 18,
  },

  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#f4f4f5",
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },

  identity: {
    flex: 1,
    paddingTop: 2,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  fullName: {
    flexShrink: 1,
    fontSize: 19,
    fontWeight: "700",
    color: "#18181b",
  },

  username: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "500",
    color: "#71717a",
  },

  bio: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
    color: "#27272a",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    gap: 4,
  },

  location: {
    flex: 1,
    fontSize: 12,
    color: "#71717a",
  },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    gap: 8,
  },

  primaryButton: {
    flex: 1,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#2563eb",
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },

  iconButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
});
