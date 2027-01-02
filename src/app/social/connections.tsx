import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Search,
  UserMinus,
  Users,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  followApi,
  type FollowUserCard,
  type RelationshipSummary,
} from "@/api/follow.api";
import { userApi } from "@/api/user.api";
import FollowActionButton from "@/components/social/FollowActionButton";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

// If your public profile route is at src/app/profile/[username].tsx, change this to "/profile"
const USER_PROFILE_ROUTE = "/users";

type SocialTab =
  | "followers"
  | "following"
  | "friends"
  | "requests"
  | "discover";

const getInitials = (fullName?: string, username?: string) => {
  const source = (fullName || username || "").trim();
  if (!source) return "U";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

export default function SocialConnectionsScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const params = useLocalSearchParams<{
    userId?: string;
    username?: string;
    initialTab?: string;
    isOwner?: string;
  }>();

  const userId = String(params.userId ?? "");
  const username = String(params.username ?? "");
  const isOwner = params.isOwner === "true";

  const initialTab: SocialTab =
    params.initialTab === "following" ||
    params.initialTab === "friends" ||
    (isOwner && params.initialTab === "requests") ||
    (isOwner && params.initialTab === "discover")
      ? (params.initialTab as SocialTab)
      : "followers";

  const [activeTab, setActiveTab] = useState<SocialTab>(initialTab);
  const [items, setItems] = useState<FollowUserCard[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FollowUserCard[]>([]);
  const [searching, setSearching] = useState(false);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const tabs = useMemo<{ key: SocialTab; label: string }[]>(() => {
    const base: { key: SocialTab; label: string }[] = [
      { key: "followers", label: "Followers" },
      { key: "following", label: "Following" },
      { key: "friends", label: "Friends" },
    ];
    if (isOwner) {
      base.push(
        { key: "requests", label: "Requests" },
        { key: "discover", label: "Find" },
      );
    }
    return base;
  }, [isOwner]);

  const fetchList = useCallback(
    async (
      tab: SocialTab,
      cursor?: string,
      mode: "initial" | "refresh" | "more" = "initial",
    ) => {
      if (tab === "discover") {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (!userId && tab !== "requests") {
        setLoading(false);
        return;
      }

      try {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);
        if (mode === "more") setLoadingMore(true);

        let res;
        if (tab === "followers") {
          res = await followApi.getFollowers(userId, cursor, 20);
        } else if (tab === "following") {
          res = await followApi.getFollowing(userId, cursor, 20);
        } else if (tab === "friends") {
          res = await followApi.getFriends(userId, cursor, 20);
        } else {
          res = await followApi.getRequests(cursor, 20);
        }

        const page = res?.data;
        const incoming: FollowUserCard[] = Array.isArray(page?.items)
          ? page.items
          : [];

        if (mode === "more") {
          setItems((prev) => {
            const seen = new Set(prev.map((u) => u.id));
            return [...prev, ...incoming.filter((u) => !seen.has(u.id))];
          });
        } else {
          setItems(incoming);
        }

        setNextCursor(page?.nextCursor ?? null);
        setHasMore(Boolean(page?.hasMore));
      } catch (error: any) {
        console.log(
          "Connections Error:",
          error?.response?.data ?? error?.message,
        );
        if (mode !== "more") setItems([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    setItems([]);
    setNextCursor(null);
    setHasMore(false);
    fetchList(activeTab, undefined, "initial");
  }, [activeTab, fetchList]);

  // Debounced People Search on Discover tab
  useEffect(() => {
    if (activeTab !== "discover") return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const res = await userApi.searchUsers(q, 20);
        if (!cancelled) {
          setSearchResults(Array.isArray(res?.data) ? res.data : []);
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 340);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeTab, searchQuery]);

  const handleLoadMore = () => {
    if (loading || refreshing || loadingMore || !hasMore || !nextCursor) return;
    fetchList(activeTab, nextCursor, "more");
  };

  const handleRelationshipUpdated = (
    targetId: string,
    next: RelationshipSummary,
  ) => {
    const patch = (list: FollowUserCard[]) =>
      list.map((u) => (u.id === targetId ? { ...u, relationship: next } : u));

    if (activeTab === "discover") {
      setSearchResults(patch);
    } else {
      setItems(patch);
    }
  };

  const handleRequestDecision = async (
    follower: FollowUserCard,
    action: "accept" | "reject",
  ) => {
    if (busyRowId) return;
    try {
      setBusyRowId(follower.id);
      if (action === "accept") {
        await followApi.acceptRequest(follower.id);
      } else {
        await followApi.rejectRequest(follower.id);
      }
      setItems((prev) => prev.filter((u) => u.id !== follower.id));
    } catch (error: any) {
      Alert.alert(
        "Request Error",
        error?.response?.data?.message ?? "Unable to update request.",
      );
    } finally {
      setBusyRowId(null);
    }
  };

  const handleRemoveFollower = (follower: FollowUserCard) => {
    Alert.alert(
      "Remove Follower",
      `Remove @${follower.username} from your followers? They won't be notified.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              setBusyRowId(follower.id);
              await followApi.removeFollower(follower.id);
              setItems((prev) => prev.filter((u) => u.id !== follower.id));
            } catch (error: any) {
              Alert.alert(
                "Error",
                error?.response?.data?.message ?? "Unable to remove follower.",
              );
            } finally {
              setBusyRowId(null);
            }
          },
        },
      ],
    );
  };

  const openProfile = (targetUsername: string) => {
    router.push(`${USER_PROFILE_ROUTE}/${targetUsername}` as any);
  };

  const renderUserRow = ({ item }: { item: FollowUserCard }) => {
    const isRowBusy = busyRowId === item.id;

    return (
      <View
        style={[
          styles.userRow,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => openProfile(item.username)}
          style={styles.userLeft}
        >
          {item.avatar ? (
            <Image
              source={{ uri: item.avatar }}
              style={[
                styles.avatar,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            />
          ) : (
            <View
              style={[
                styles.avatarFallback,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.avatarInitials, { color: colors.text }]}>
                {getInitials(item.fullName, item.username)}
              </Text>
            </View>
          )}

          <View style={styles.userMeta}>
            <View style={styles.nameRow}>
              <Text
                numberOfLines={1}
                style={[styles.fullName, { color: colors.text }]}
              >
                {item.fullName}
              </Text>
              {item.isVerified ? (
                <BadgeCheck size={14} strokeWidth={2.2} color={accentBg} />
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[styles.username, { color: colors.textMuted }]}
            >
              @{item.username}
            </Text>
          </View>
        </Pressable>

        {activeTab === "requests" ? (
          <View style={styles.requestBtns}>
            <Pressable
              onPress={() => handleRequestDecision(item, "accept")}
              disabled={isRowBusy}
              accessibilityLabel="Accept request"
              style={[
                styles.reqAcceptBtn,
                { backgroundColor: accentBg, opacity: isRowBusy ? 0.6 : 1 },
              ]}
            >
              {isRowBusy ? (
                <ActivityIndicator size="small" color={accentFg} />
              ) : (
                <Check size={15} strokeWidth={2.5} color={accentFg} />
              )}
            </Pressable>

            <Pressable
              onPress={() => handleRequestDecision(item, "reject")}
              disabled={isRowBusy}
              accessibilityLabel="Decline request"
              style={[
                styles.reqRejectBtn,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  opacity: isRowBusy ? 0.6 : 1,
                },
              ]}
            >
              <X size={15} strokeWidth={2.3} color={colors.text} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.rowRight}>
            <FollowActionButton
              targetUserId={item.id}
              targetUsername={item.username}
              relationship={item.relationship}
              size="sm"
              onUpdated={(next) => handleRelationshipUpdated(item.id, next)}
            />

            {isOwner && activeTab === "followers" ? (
              <Pressable
                onPress={() => handleRemoveFollower(item)}
                disabled={isRowBusy}
                hitSlop={8}
                accessibilityLabel="Remove follower"
                style={[
                  styles.removeBtn,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <UserMinus size={14} strokeWidth={2} color={colors.iconMuted} />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    );
  };

  const data = activeTab === "discover" ? searchResults : items;

  const emptyCopy =
    activeTab === "discover"
      ? searchQuery.trim()
        ? {
            title: "No people found",
            sub: `No LocalLens users match "${searchQuery.trim()}".`,
          }
        : {
            title: "Find friends on LocalLens",
            sub: "Search by name or @username to follow and connect.",
          }
      : activeTab === "requests"
        ? {
            title: "No pending requests",
            sub: "When someone asks to follow your private account, they'll appear here.",
          }
        : activeTab === "friends"
          ? {
              title: "No friends yet",
              sub: "Follow each other back to become Friends and unlock direct messaging.",
            }
          : activeTab === "followers"
            ? {
                title: "No followers yet",
                sub: "Share your LocalLens profile or post great local spots to grow.",
              }
            : {
                title: "Not following anyone yet",
                sub: "Discover local explorers and follow them to see their places.",
              };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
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
            <ArrowLeft size={18} strokeWidth={2.2} color={colors.text} />
          </Pressable>

          <Text
            numberOfLines={1}
            style={[styles.headerTitle, { color: colors.text }]}
          >
            {username ? `@${username}` : "Connections"}
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRail}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: active ? accentBg : colors.surface,
                    borderColor: active ? accentBg : colors.border,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.tabChipText,
                    { color: active ? accentFg : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Search Bar (Discover Tab) */}
      {activeTab === "discover" ? (
        <View style={styles.searchWrap}>
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Search size={17} strokeWidth={2} color={colors.iconMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search name or @username..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searching ? (
              <ActivityIndicator size="small" color={accentBg} />
            ) : searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                <X size={16} strokeWidth={2.2} color={colors.iconMuted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* List */}
      {loading && activeTab !== "discover" ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={renderUserRow}
          contentContainerStyle={[
            styles.listContent,
            data.length === 0 && styles.emptyGrow,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={activeTab !== "discover" ? handleLoadMore : undefined}
          onEndReachedThreshold={0.4}
          refreshControl={
            activeTab !== "discover" ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchList(activeTab, undefined, "refresh")}
                tintColor={colors.text}
                colors={[accentBg]}
              />
            ) : undefined
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={accentBg} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <View
                style={[
                  styles.emptyIcon,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Users size={24} strokeWidth={1.8} color={colors.iconMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {emptyCopy.title}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                {emptyCopy.sub}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
  },
  topRow: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    marginHorizontal: 12,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  headerSpacer: { width: 36 },
  tabsRail: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabChipText: {
    fontSize: 13,
    fontWeight: "700",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  searchBox: {
    height: 46,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 14.5,
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  emptyGrow: {
    flexGrow: 1,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 11,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  userLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 15,
    fontWeight: "700",
  },
  userMeta: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  fullName: {
    flexShrink: 1,
    fontSize: 14.5,
    fontWeight: "700",
  },
  username: {
    marginTop: 1,
    fontSize: 12.5,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  requestBtns: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  reqAcceptBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  reqRejectBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16.5,
    fontWeight: "700",
    textAlign: "center",
  },
  emptySub: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: "center",
  },
});
