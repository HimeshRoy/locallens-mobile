import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Lock,
  RefreshCw,
  UserX,
  MoreVertical,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { chatApi } from "@/api/chat.api";
import { safetyApi } from "@/api/safety.api";
import ReportModal from "@/components/safety/ReportModal";
import type { RelationshipSummary } from "@/api/follow.api";
import { userApi } from "@/api/user.api";
import ProfileTabs, { ProfileTab } from "@/components/profile/ProfileTabs";
import PublicCollectionsTab from "@/components/profile/PublicCollectionsTab";
import PublicPlacesTab from "@/components/profile/PublicPlacesTab";
import PublicProfileHeader from "@/components/profile/PublicProfileHeader";
import PublicProfileStats from "@/components/profile/PublicProfileStats";
import PublicReviewsTab from "@/components/profile/PublicReviewsTab";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

type PublicTab = "reviews" | "collections" | "places";

const showToast = (message: string) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  }
};

export default function PublicProfileScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const { username } = useLocalSearchParams<{ username: string }>();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<PublicTab>("reviews");

  const [reportOpen, setReportOpen] = useState(false);

  const handleOpenSafetyMenu = () => {
    if (!profile?.id) return;

    Alert.alert(`@${profile.username}`, undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Report User",
        onPress: () => setReportOpen(true),
      },
      {
        text: "Block User",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            `Block @${profile.username}?`,
            "They won't be able to follow or message you, and any existing follow connection will be removed.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Block",
                style: "destructive",
                onPress: async () => {
                  try {
                    await safetyApi.blockUser(profile.id);
                    showToast(`Blocked @${profile.username}`);
                    handleBack();
                  } catch (error: any) {
                    Alert.alert(
                      "Error",
                      error?.response?.data?.message ?? "Unable to block user.",
                    );
                  }
                },
              },
            ],
          );
        },
      },
    ]);
  };

  const hasLoadedRef = useRef(false);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const loadProfile = useCallback(
    async (mode: "initial" | "refresh" | "silent" = "initial") => {
      if (!username) {
        setLoading(false);
        return;
      }

      try {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);

        const response = await userApi.getPublicProfile(username);
        setProfile(response?.data ?? null);
        hasLoadedRef.current = true;
      } catch (error: any) {
        console.log(
          "Public Profile Error:",
          error.response?.data ?? error.message,
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [username],
  );

  useEffect(() => {
    hasLoadedRef.current = false;
    loadProfile("initial");
  }, [loadProfile]);

  // Keep counts and relationship synced when returning from Connections / Requests
  useFocusEffect(
    useCallback(() => {
      if (hasLoadedRef.current) {
        loadProfile("silent");
      }
    }, [loadProfile]),
  );

  const handleRefresh = async () => {
    if (refreshing) return;
    await loadProfile("refresh");
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleShare = async () => {
    if (!profile?.username) return;

    const url = `https://locallensai.in/users/${profile.username}`;

    try {
      await Share.share({
        title: `${profile.fullName} on LocalLens`,
        message: `Check out @${profile.username} on LocalLens.\n${url}`,
        url,
      });
    } catch (error: any) {
      if (error?.message !== "User did not share") {
        console.log("Share Error:", error);
      }
    }
  };

  const handleRelationshipChange = (
    next: RelationshipSummary,
    deltaFollowers: -1 | 0 | 1,
  ) => {
    let shouldRefetchContent = false;

    setProfile((prev: any) => {
      if (!prev) return prev;

      const wasFriend = Boolean(prev.relationship?.isFriend);
      const friendDelta =
        !wasFriend && next.isFriend ? 1 : wasFriend && !next.isFriend ? -1 : 0;

      const shouldLockNow = Boolean(
        prev.isPrivate && next.status !== "SELF" && !next.isFollowing,
      );

      if (prev.isLocked && !shouldLockNow) {
        shouldRefetchContent = true;
      }

      if (!wasFriend && next.isFriend) {
        showToast(`You and @${prev.username} are now friends!`);
      } else if (next.isRequested) {
        showToast("Follow request sent.");
      }

      return {
        ...prev,
        relationship: next,
        followersCount: Math.max(
          0,
          Number(prev.followersCount ?? 0) + deltaFollowers,
        ),
        friendsCount: Math.max(0, Number(prev.friendsCount ?? 0) + friendDelta),
        isLocked: shouldLockNow,
        canViewContent: !shouldLockNow,
        ...(shouldLockNow ? { places: [], reviews: [], collections: [] } : {}),
      };
    });

    if (shouldRefetchContent) {
      loadProfile("silent");
    }
  };

  const handleMessage = async () => {
    if (!profile?.id) return;
    try {
      const res = await chatApi.startConversation(profile.id);
      const convId = res?.data?.id;
      if (convId) {
        router.push({
          pathname: `/messages/${convId}` as any,
          params: {
            peerName: profile.fullName,
            peerUsername: profile.username,
            peerAvatar: profile.avatar ?? "",
          },
        });
      }
    } catch (error: any) {
      Alert.alert(
        "Unable to Message",
        error?.response?.data?.message ??
          "You must be Friends to message this user.",
      );
    }
  };

  const handleTabChange = (tab: ProfileTab) => {
    if (tab !== "saved") {
      setActiveTab(tab);
    }
  };

  const headerTitle = profile?.username
    ? `@${profile.username}`
    : username
      ? `@${username}`
      : "Profile";

  const isLocked = Boolean(profile?.isLocked);

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text
          numberOfLines={1}
          style={[styles.topTitle, { color: colors.text }]}
        >
          {headerTitle}
        </Text>

        {profile && profile.relationship?.status !== "SELF" ? (
          <Pressable
            onPress={handleOpenSafetyMenu}
            hitSlop={10}
            accessibilityLabel="More options"
            style={({ pressed }) => [
              styles.backBtn,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <MoreVertical size={18} strokeWidth={2.2} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.topBarSpacer} />
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading profile...
          </Text>
        </View>
      ) : !profile ? (
        <View style={styles.center}>
          <View
            style={[
              styles.errorCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <UserX size={24} strokeWidth={1.8} color={colors.text} />
          </View>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Profile not found
          </Text>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            This user does not exist or is no longer active.
          </Text>
          <Pressable
            onPress={() => loadProfile("initial")}
            style={({ pressed }) => [
              styles.retryButton,
              {
                backgroundColor: accentBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <RefreshCw size={15} strokeWidth={2.2} color={accentFg} />
            <Text style={[styles.retryText, { color: accentFg }]}>
              Try Again
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.text}
              colors={[accentBg]}
              progressBackgroundColor={colors.surfaceElevated}
            />
          }
        >
          <PublicProfileHeader
            profile={profile}
            onRelationshipChange={handleRelationshipChange}
            onMessage={handleMessage}
            onShare={handleShare}
          />

          {isLocked ? (
            <View
              style={[
                styles.privateCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.privateIconWrap,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Lock size={22} strokeWidth={1.9} color={colors.text} />
              </View>

              <Text style={[styles.privateTitle, { color: colors.text }]}>
                This account is private
              </Text>
              <Text
                style={[
                  styles.privateSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {profile.relationship?.isRequested
                  ? `Your follow request is pending. Once @${profile.username} approves it, you'll be able to view their places, reviews, and collections.`
                  : `Follow @${profile.username} to see their places, reviews, and collections.`}
              </Text>
            </View>
          ) : (
            <>
              <PublicProfileStats
                profile={profile}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
              />

              <ProfileTabs
                activeTab={activeTab}
                onTabChange={handleTabChange}
                isOwner={false}
              />

              <View style={styles.tabContent}>
                {activeTab === "reviews" && (
                  <PublicReviewsTab profile={profile} />
                )}
                {activeTab === "collections" && (
                  <PublicCollectionsTab profile={profile} />
                )}
                {activeTab === "places" && (
                  <PublicPlacesTab profile={profile} />
                )}
              </View>
            </>
          )}
        </ScrollView>
      )}
      {profile ? (
        <ReportModal
          visible={reportOpen}
          targetType="USER"
          targetId={profile.id}
          targetLabel={`@${profile.username}`}
          onClose={() => setReportOpen(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    marginHorizontal: 10,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  topBarSpacer: {
    width: 36,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  tabContent: {
    width: "100%",
  },
  privateCard: {
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  privateIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  privateTitle: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  privateSubtitle: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "500",
  },
  errorCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  errorText: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 999,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
