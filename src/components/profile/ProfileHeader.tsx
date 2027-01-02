import { useRouter } from "expo-router";
import {
  BadgeCheck,
  ChevronRight,
  Lock,
  MapPin,
  Settings,
  Share2,
  UserPlus,
} from "lucide-react-native";
import { Image, Pressable, Share, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface ProfileHeaderProps {
  profile: any;
  onSettings?: () => void;
  onShare?: () => void;
}

const getInitials = (fullName?: string, username?: string) => {
  const source = (fullName || username || "").trim();
  if (!source) return "U";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const formatCompactCount = (value: number) => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
};

export default function ProfileHeader({
  profile,
  onSettings,
  onShare,
}: ProfileHeaderProps) {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const isOfficial = profile.fullName?.trim().toLowerCase() === "locallens";
  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const followersCount = Number(profile.followersCount ?? 0);
  const followingCount = Number(profile.followingCount ?? 0);
  const friendsCount = Number(profile.friendsCount ?? 0);
  const pendingRequestsCount = Number(profile.pendingRequestsCount ?? 0);

  const locationText = [profile.city, profile.country]
    .filter(Boolean)
    .join(", ");

  const openConnections = (
    tab: "followers" | "following" | "friends" | "requests" | "discover",
  ) => {
    router.push({
      pathname: "/social/connections" as any,
      params: {
        userId: profile.id,
        username: profile.username,
        initialTab: tab,
        isOwner: "true",
      },
    });
  };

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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topRow}>
        <View style={styles.avatarContainer}>
          {profile.avatar ? (
            <Image
              source={{ uri: profile.avatar }}
              style={[
                styles.avatar,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            />
          ) : (
            <View
              style={[
                styles.avatarFallback,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.avatarInitials, { color: colors.text }]}>
                {getInitials(profile.fullName, profile.username)}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text
              style={[styles.fullName, { color: colors.text }]}
              numberOfLines={1}
            >
              {profile.fullName}
            </Text>

            {isOfficial || profile.isVerified ? (
              <BadgeCheck size={18} strokeWidth={2.2} color={accentBg} />
            ) : null}

            {profile.isPrivate ? (
              <Lock size={14} strokeWidth={2.1} color={colors.textMuted} />
            ) : null}
          </View>

          <Text
            style={[styles.username, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            @{profile.username}
          </Text>

          {profile.bio ? (
            <Text style={[styles.bio, { color: colors.textSecondary }]}>
              {profile.bio}
            </Text>
          ) : null}

          {locationText ? (
            <View style={styles.locationRow}>
              <MapPin size={13} strokeWidth={1.9} color={colors.textMuted} />
              <Text
                style={[styles.location, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {locationText}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Followers / Following / Friends Bar */}
      <View
        style={[
          styles.socialRow,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => openConnections("followers")}
          style={({ pressed }) => [
            styles.socialCell,
            pressed && { backgroundColor: colors.surfacePressed },
          ]}
        >
          <Text style={[styles.socialCount, { color: colors.text }]}>
            {formatCompactCount(followersCount)}
          </Text>
          <Text style={[styles.socialLabel, { color: colors.textMuted }]}>
            Followers
          </Text>
        </Pressable>

        <View
          style={[styles.socialDivider, { backgroundColor: colors.border }]}
        />

        <Pressable
          onPress={() => openConnections("following")}
          style={({ pressed }) => [
            styles.socialCell,
            pressed && { backgroundColor: colors.surfacePressed },
          ]}
        >
          <Text style={[styles.socialCount, { color: colors.text }]}>
            {formatCompactCount(followingCount)}
          </Text>
          <Text style={[styles.socialLabel, { color: colors.textMuted }]}>
            Following
          </Text>
        </Pressable>

        <View
          style={[styles.socialDivider, { backgroundColor: colors.border }]}
        />

        <Pressable
          onPress={() => openConnections("friends")}
          style={({ pressed }) => [
            styles.socialCell,
            pressed && { backgroundColor: colors.surfacePressed },
          ]}
        >
          <Text style={[styles.socialCount, { color: colors.text }]}>
            {formatCompactCount(friendsCount)}
          </Text>
          <Text style={[styles.socialLabel, { color: colors.textMuted }]}>
            Friends
          </Text>
        </Pressable>
      </View>

      {/* Pending Follow Requests Banner */}
      {pendingRequestsCount > 0 ? (
        <Pressable
          onPress={() => openConnections("requests")}
          style={({ pressed }) => [
            styles.requestsBanner,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: accentBg,
            },
          ]}
        >
          <View style={styles.requestsLeft}>
            <View style={[styles.requestsBadge, { backgroundColor: accentBg }]}>
              <Text style={[styles.requestsBadgeText, { color: accentFg }]}>
                {pendingRequestsCount}
              </Text>
            </View>
            <View>
              <Text style={[styles.requestsTitle, { color: colors.text }]}>
                Follow {pendingRequestsCount === 1 ? "request" : "requests"}
              </Text>
              <Text
                style={[styles.requestsSub, { color: colors.textSecondary }]}
              >
                Approve or decline pending requests
              </Text>
            </View>
          </View>
          <ChevronRight size={17} strokeWidth={2.2} color={colors.iconMuted} />
        </Pressable>
      ) : null}

      {/* Action Buttons */}
      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push("/profile/edit" as any)}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              backgroundColor: accentBg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[styles.primaryButtonText, { color: accentFg }]}>
            Edit Profile
          </Text>
        </Pressable>

        <Pressable
          onPress={() => openConnections("discover")}
          accessibilityLabel="Find friends"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <UserPlus size={18} strokeWidth={1.9} color={colors.icon} />
        </Pressable>

        <Pressable
          onPress={onShare ?? handleShare}
          accessibilityLabel="Share profile"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Share2 size={18} strokeWidth={1.9} color={colors.icon} />
        </Pressable>

        <Pressable
          onPress={
            onSettings ?? (() => router.push("/profile/settings" as any))
          }
          accessibilityLabel="Settings"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Settings size={18} strokeWidth={1.9} color={colors.icon} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatarFallback: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 25,
    fontWeight: "700",
    letterSpacing: 0.4,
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
    letterSpacing: -0.3,
  },
  username: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "500",
  },
  bio: {
    marginTop: 8,
    fontSize: 13.5,
    lineHeight: 19,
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
    fontWeight: "500",
  },
  socialRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  socialCell: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  socialCount: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  socialLabel: {
    marginTop: 1,
    fontSize: 11.5,
    fontWeight: "600",
  },
  socialDivider: {
    width: StyleSheet.hairlineWidth,
    height: 26,
  },
  requestsBanner: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  requestsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  requestsBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    paddingHorizontal: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  requestsBadgeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  requestsTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  requestsSub: {
    marginTop: 1,
    fontSize: 11.5,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 8,
  },
  primaryButton: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
