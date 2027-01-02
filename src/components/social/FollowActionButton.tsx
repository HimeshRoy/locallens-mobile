import { Check, Clock, UserCheck, UserPlus, Users } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { followApi, type RelationshipSummary } from "@/api/follow.api";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface FollowActionButtonProps {
  targetUserId: string;
  targetUsername?: string;
  relationship: RelationshipSummary;
  onUpdated: (next: RelationshipSummary, deltaFollowers: -1 | 0 | 1) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
}

export default function FollowActionButton({
  targetUserId,
  targetUsername,
  relationship,
  onUpdated,
  size = "md",
  fullWidth = false,
}: FollowActionButtonProps) {
  const { colors, isDark } = useAppTheme();
  const [busy, setBusy] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  if (relationship.status === "SELF") {
    return null;
  }

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const isPrimary =
    relationship.status === "NONE" || relationship.status === "FOLLOWS_YOU";

  const animatePress = (toValue: number) => {
    Animated.timing(scale, {
      toValue,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const executeFollow = async () => {
    try {
      setBusy(true);
      const res = await followApi.follow(targetUserId);
      const next: RelationshipSummary | undefined = res?.data?.relationship;
      if (next) {
        const delta: -1 | 0 | 1 =
          !relationship.isFollowing && next.isFollowing ? 1 : 0;
        onUpdated(next, delta);
      }
    } catch (error: any) {
      Alert.alert(
        "Action Failed",
        error?.response?.data?.message ?? "Unable to follow right now.",
      );
    } finally {
      setBusy(false);
    }
  };

  const executeUnfollow = async () => {
    try {
      setBusy(true);
      const res = await followApi.unfollow(targetUserId);
      const next: RelationshipSummary | undefined = res?.data?.relationship;
      if (next) {
        const delta: -1 | 0 | 1 =
          relationship.isFollowing && !next.isFollowing ? -1 : 0;
        onUpdated(next, delta);
      }
    } catch (error: any) {
      Alert.alert(
        "Action Failed",
        error?.response?.data?.message ?? "Unable to update follow status.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePress = () => {
    if (busy) return;

    if (isPrimary) {
      executeFollow();
      return;
    }

    const handleLabel = targetUsername ? `@${targetUsername}` : "this user";

    if (relationship.status === "REQUESTED") {
      Alert.alert(
        "Cancel Follow Request",
        `Withdraw your follow request to ${handleLabel}?`,
        [
          { text: "Keep", style: "cancel" },
          {
            text: "Withdraw",
            style: "destructive",
            onPress: executeUnfollow,
          },
        ],
      );
      return;
    }

    Alert.alert(
      relationship.status === "FRIENDS" ? "Remove Friend" : "Unfollow",
      relationship.status === "FRIENDS"
        ? `Unfollowing ${handleLabel} will also remove them from your Friends list.`
        : `Stop following ${handleLabel}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unfollow",
          style: "destructive",
          onPress: executeUnfollow,
        },
      ],
    );
  };

  let label = "Follow";
  let Icon = UserPlus;

  if (relationship.status === "FOLLOWS_YOU") {
    label = "Follow Back";
    Icon = UserPlus;
  } else if (relationship.status === "REQUESTED") {
    label = "Requested";
    Icon = Clock;
  } else if (relationship.status === "FOLLOWING") {
    label = "Following";
    Icon = Check;
  } else if (relationship.status === "FRIENDS") {
    label = "Friends";
    Icon = Users;
  }

  const iconSize = size === "sm" ? 13 : 15;
  const fgColor = isPrimary ? accentFg : colors.text;

  return (
    <Pressable
      onPress={handlePress}
      disabled={busy}
      onPressIn={() => !busy && animatePress(0.96)}
      onPressOut={() => animatePress(1)}
      style={fullWidth ? styles.fullWidthWrap : undefined}
    >
      <Animated.View
        style={[
          styles.button,
          size === "sm" ? styles.buttonSm : styles.buttonMd,
          {
            backgroundColor: isPrimary ? accentBg : colors.surface,
            borderColor: isPrimary ? accentBg : colors.border,
            opacity: busy ? 0.65 : 1,
            transform: [{ scale }],
          },
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={fgColor} />
        ) : (
          <View style={styles.content}>
            {relationship.status === "FRIENDS" ? (
              <UserCheck size={iconSize} strokeWidth={2.2} color={accentBg} />
            ) : (
              <Icon size={iconSize} strokeWidth={2.2} color={fgColor} />
            )}
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[
                size === "sm" ? styles.labelSm : styles.labelMd,
                { color: fgColor },
              ]}
            >
              {label}
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fullWidthWrap: {
    flex: 1,
  },
  button: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonSm: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    minWidth: 96,
  },
  buttonMd: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  labelSm: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  labelMd: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
});
