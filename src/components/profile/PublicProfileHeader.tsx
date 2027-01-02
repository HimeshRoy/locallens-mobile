import { useRouter } from "expo-router";
import {
  BadgeCheck,
  Check,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { followApi, type RelationshipSummary } from "@/api/follow.api";
import FollowActionButton from "@/components/social/FollowActionButton";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

const DEFAULT_RELATIONSHIP: RelationshipSummary = {
  status: "NONE",
  isFollowing: false,
  isRequested: false,
  followsYou: false,
  hasIncomingRequest: false,
  isFriend: false,
  canMessage: false,
};

interface PublicProfileHeaderProps {
  profile: any;
  onRelationshipChange?: (
    next: RelationshipSummary,
    deltaFollowers: -1 | 0 | 1,
  ) => void;
  onMessage?: () => void;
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

export default function PublicProfileHeader({
  profile,
  onRelationshipChange,
  onMessage,
  onShare,
}: PublicProfileHeaderProps) {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const [handlingRequest, setHandlingRequest] = useState<
    "accept" | "reject" | null
  >(null);

  const relationship: RelationshipSummary =
    profile.relationship ?? DEFAULT_RELATIONSHIP;

  const isOfficial = profile.fullName?.trim().toLowerCase() === "locallens";
  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const locationText = [profile.city, profile.country]
    .filter(Boolean)
    .join(", ");

  const followersCount = Number(profile.followersCount ?? 0);
  const followingCount = Number(profile.followingCount ?? 0);
  const friendsCount = Number(profile.friendsCount ?? 0);
  const isLocked = Boolean(profile.isLocked);

  const openConnections = (tab: "followers" | "following" | "friends") => {
    if (isLocked) return;
    router.push({
      pathname: "/social/connections" as any,
      params: {
        userId: profile.id,
        username: profile.username,
        initialTab: tab,
        isOwner: "false",
      },
    });
  };

  const handleIncomingRequest = async (action: "accept" | "reject") => {
    if (handlingRequest) return;
    try {
      setHandlingRequest(action);
      const res =
        action === "accept"
          ? await followApi.acceptRequest(profile.id)
          : await followApi.rejectRequest(profile.id);
      const next: RelationshipSummary | undefined = res?.data?.relationship;
      if (next) {
        onRelationshipChange?.(next, 0);
      }
    } catch (error: any) {
      Alert.alert(
        "Request Error",
        error?.response?.data?.message ?? "Unable to handle follow request.",
      );
    } finally {
      setHandlingRequest(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Incoming Follow Request Banner */}
      {relationship.hasIncomingRequest ? (
        <View
          style={[
            styles.incomingBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.incomingText, { color: colors.text }]}>
            <Text style={{ fontWeight: "700" }}>@{profile.username}</Text> wants
            to follow you
          </Text>

          <View style={styles.incomingActions}>
            <Pressable
              onPress={() => handleIncomingRequest("accept")}
              disabled={Boolean(handlingRequest)}
              style={({ pressed }) => [
                styles.incomingPrimaryBtn,
                {
                  backgroundColor: accentBg,
                  opacity: handlingRequest ? 0.6 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {handlingRequest === "accept" ? (
                <ActivityIndicator size="small" color={accentFg} />
              ) : (
                <>
                  <Check size={14} strokeWidth={2.5} color={accentFg} />
                  <Text
                    style={[styles.incomingPrimaryText, { color: accentFg }]}
                  >
                    Accept
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => handleIncomingRequest("reject")}
              disabled={Boolean(handlingRequest)}
              style={({ pressed }) => [
                styles.incomingSecondaryBtn,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  opacity: handlingRequest ? 0.6 : pressed ? 0.75 : 1,
                },
              ]}
            >
              {handlingRequest === "reject" ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <>
                  <X size={14} strokeWidth={2.3} color={colors.text} />
                  <Text
                    style={[
                      styles.incomingSecondaryText,
                      { color: colors.text },
                    ]}
                  >
                    Decline
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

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

          <View style={styles.handleRow}>
            <Text
              style={[styles.username, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              @{profile.username}
            </Text>

            {relationship.followsYou && !relationship.isFriend ? (
              <View
                style={[
                  styles.followsYouPill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.followsYouText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Follows you
                </Text>
              </View>
            ) : null}
          </View>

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
            opacity: isLocked ? 0.72 : 1,
          },
        ]}
      >
        <Pressable
          disabled={isLocked}
          onPress={() => openConnections("followers")}
          style={({ pressed }) => [
            styles.socialCell,
            pressed && !isLocked && { backgroundColor: colors.surfacePressed },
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
          disabled={isLocked}
          onPress={() => openConnections("following")}
          style={({ pressed }) => [
            styles.socialCell,
            pressed && !isLocked && { backgroundColor: colors.surfacePressed },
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
          disabled={isLocked}
          onPress={() => openConnections("friends")}
          style={({ pressed }) => [
            styles.socialCell,
            pressed && !isLocked && { backgroundColor: colors.surfacePressed },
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

      {/* Primary Action Row: Follow/Follow Back/Friends + Message (for Friends) + Share */}
      <View style={styles.actions}>
        <FollowActionButton
          targetUserId={profile.id}
          targetUsername={profile.username}
          relationship={relationship}
          fullWidth
          onUpdated={(next, delta) => onRelationshipChange?.(next, delta)}
        />

        {relationship.canMessage ? (
          <Pressable
            onPress={() => {
              if (onMessage) {
                onMessage();
              } else {
                Alert.alert(
                  "Direct Messages",
                  "Real-time chat is coming right up in Phase 3!",
                );
              }
            }}
            style={({ pressed }) => [
              styles.messageButton,
              {
                backgroundColor: accentBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <MessageCircle size={16} strokeWidth={2.2} color={accentFg} />
            <Text style={[styles.messageText, { color: accentFg }]}>
              Message
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onShare}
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
  incomingBar: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  incomingText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  incomingActions: {
    flexDirection: "row",
    gap: 8,
  },
  incomingPrimaryBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  incomingPrimaryText: {
    fontSize: 13,
    fontWeight: "700",
  },
  incomingSecondaryBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  incomingSecondaryText: {
    fontSize: 13,
    fontWeight: "600",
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
  handleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 2,
  },
  username: {
    fontSize: 13,
    fontWeight: "500",
  },
  followsYouPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  followsYouText: {
    fontSize: 10.5,
    fontWeight: "700",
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 8,
  },
  messageButton: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  messageText: {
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
