import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  MessageCircle,
  Search,
  SquarePen,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  chatApi,
  type ChatConversationItem,
  type ChatMessageItem,
  type LastMessageSnapshot,
} from "@/api/chat.api";
import { followApi, type FollowUserCard } from "@/api/follow.api";
import { useAppTheme } from "@/hooks/use-theme";
import { connectChatSocket } from "@/services/chat-socket";
import { useAuthStore } from "@/store/auth.store";
import { useChatStore } from "@/store/chat.store";

const BRAND_BLUE = "#1D4ED8";

const getInitials = (fullName?: string, username?: string) => {
  const src = (fullName || username || "").trim();
  if (!src) return "U";
  const parts = src.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
};

const formatRelativeTime = (iso?: string) => {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

export default function MessagesInboxScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const authState = useAuthStore((s) => s as any);
  const currentUserId: string = authState?.user?.id ?? "";
  const token: string | null = authState?.token ?? null;
  const refreshUnreadCount = useChatStore((s) => s.refreshUnreadCount);

  const [conversations, setConversations] = useState<ChatConversationItem[]>(
    [],
  );
  const [search, setSearch] = useState("");
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // New chat friend picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [friends, setFriends] = useState<FollowUserCard[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [startingUserId, setStartingUserId] = useState<string | null>(null);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const fetchConversations = useCallback(
    async (
      before?: string,
      mode: "initial" | "refresh" | "more" = "initial",
    ) => {
      try {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);
        if (mode === "more") setLoadingMore(true);

        const res = await chatApi.listConversations(before, 20);
        const page = res?.data;
        const incoming: ChatConversationItem[] = Array.isArray(page?.items)
          ? page.items
          : [];

        if (mode === "more") {
          setConversations((prev) => {
            const seen = new Set(prev.map((c) => c.id));
            return [...prev, ...incoming.filter((c) => !seen.has(c.id))];
          });
        } else {
          setConversations(incoming);
        }

        setNextBefore(page?.nextBefore ?? null);
        setHasMore(Boolean(page?.hasMore));
      } catch (error: any) {
        console.log("Inbox Error:", error?.response?.data ?? error?.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      fetchConversations(
        undefined,
        conversations.length === 0 ? "initial" : "refresh",
      );
      refreshUnreadCount();
    }, [fetchConversations, refreshUnreadCount]),
  );

  // Live inbox updates via Socket.IO
  useEffect(() => {
    if (!token) return;
    const socket = connectChatSocket(token);

    const handleNewMessage = (payload: {
      conversationId: string;
      message: ChatMessageItem;
      lastMessage: LastMessageSnapshot;
    }) => {
      const isMine = payload.message.senderId === currentUserId;

      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === payload.conversationId);
        if (idx === -1) {
          // Brand-new conversation — reload inbox to fetch peer metadata
          fetchConversations(undefined, "refresh");
          return prev;
        }

        const existing = prev[idx];
        const updated: ChatConversationItem = {
          ...existing,
          lastMessage: payload.lastMessage,
          lastMessageAt: payload.message.createdAt,
          unreadCount: isMine ? existing.unreadCount : existing.unreadCount + 1,
        };

        const rest = prev.filter((c) => c.id !== payload.conversationId);
        return [updated, ...rest];
      });
    };

    const handleDeleted = (payload: {
      conversationId: string;
      messageId: string;
    }) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === payload.conversationId &&
          c.lastMessage?.messageId === payload.messageId
            ? {
                ...c,
                lastMessage: { ...c.lastMessage, text: "Message unsent" },
              }
            : c,
        ),
      );
    };

    socket.on("chat:new_message", handleNewMessage);
    socket.on("chat:message_deleted", handleDeleted);

    return () => {
      socket.off("chat:new_message", handleNewMessage);
      socket.off("chat:message_deleted", handleDeleted);
    };
  }, [token, currentUserId, fetchConversations]);

  const openNewChatPicker = async () => {
    setPickerOpen(true);
    if (!currentUserId) return;

    try {
      setFriendsLoading(true);
      const res = await followApi.getFriends(currentUserId, undefined, 50);
      setFriends(Array.isArray(res?.data?.items) ? res.data.items : []);
    } catch {
      setFriends([]);
    } finally {
      setFriendsLoading(false);
    }
  };

  const handleStartChatWithFriend = async (friend: FollowUserCard) => {
    if (startingUserId) return;
    try {
      setStartingUserId(friend.id);
      const res = await chatApi.startConversation(friend.id);
      const convId = res?.data?.id;
      if (convId) {
        setPickerOpen(false);
        router.push({
          pathname: `/messages/${convId}` as any,
          params: {
            peerName: friend.fullName,
            peerUsername: friend.username,
            peerAvatar: friend.avatar ?? "",
          },
        });
      }
    } catch (error: any) {
      Alert.alert(
        "Unable to Message",
        error?.response?.data?.message ?? "Could not start conversation.",
      );
    } finally {
      setStartingUserId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.peer.fullName.toLowerCase().includes(q) ||
        c.peer.username.toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const renderConversationRow = ({ item }: { item: ChatConversationItem }) => {
    const hasUnread = item.unreadCount > 0;
    const isMine = item.lastMessage?.senderId === currentUserId;
    const isPlace = item.lastMessage?.type === "PLACE";
    const preview = item.lastMessage
      ? `${isMine ? "You: " : ""}${item.lastMessage.text}`
      : "Start chatting";

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: `/messages/${item.id}` as any,
            params: {
              peerName: item.peer.fullName,
              peerUsername: item.peer.username,
              peerAvatar: item.peer.avatar ?? "",
            },
          })
        }
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed
              ? colors.surfacePressed
              : colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.avatarWrap}>
          {item.peer.avatar ? (
            <Image
              source={{ uri: item.peer.avatar }}
              style={[
                styles.avatar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            />
          ) : (
            <View
              style={[
                styles.avatarFallback,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.avatarInitials, { color: colors.text }]}>
                {getInitials(item.peer.fullName, item.peer.username)}
              </Text>
            </View>
          )}
          {item.peer.isOnline ? (
            <View
              style={[styles.onlineDot, { borderColor: colors.background }]}
            />
          ) : null}
        </View>

        <View style={styles.rowCenter}>
          <View style={styles.rowTopLine}>
            <View style={styles.nameWrap}>
              <Text
                numberOfLines={1}
                style={[
                  styles.name,
                  {
                    color: colors.text,
                    fontWeight: hasUnread ? "800" : "700",
                  },
                ]}
              >
                {item.peer.fullName}
              </Text>
              {item.peer.isVerified ? (
                <BadgeCheck size={14} strokeWidth={2.2} color={accentBg} />
              ) : null}
            </View>

            <Text
              style={[
                styles.time,
                { color: hasUnread ? accentBg : colors.textMuted },
              ]}
            >
              {formatRelativeTime(item.lastMessageAt)}
            </Text>
          </View>

          <View style={styles.rowBottomLine}>
            <View style={styles.previewWrap}>
              {isPlace ? (
                <MapPin
                  size={13}
                  strokeWidth={2.1}
                  color={hasUnread ? colors.text : colors.textMuted}
                />
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  styles.preview,
                  {
                    color: hasUnread ? colors.text : colors.textSecondary,
                    fontWeight: hasUnread ? "600" : "400",
                  },
                ]}
              >
                {preview}
              </Text>
            </View>

            {hasUnread ? (
              <View style={[styles.unreadBadge, { backgroundColor: accentBg }]}>
                <Text style={[styles.unreadText, { color: accentFg }]}>
                  {item.unreadCount > 99 ? "99+" : item.unreadCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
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
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={18} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text style={[styles.title, { color: colors.text }]}>Messages</Text>

        <Pressable
          onPress={openNewChatPicker}
          hitSlop={10}
          accessibilityLabel="New message"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <SquarePen size={17} strokeWidth={2.1} color={colors.text} />
        </Pressable>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Search size={16} strokeWidth={2} color={colors.iconMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <X size={15} strokeWidth={2.2} color={colors.iconMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Conversations List */}
      {loading && conversations.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderConversationRow}
          contentContainerStyle={
            filtered.length === 0 ? styles.emptyGrow : undefined
          }
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (!loading && !loadingMore && hasMore && nextBefore) {
              fetchConversations(nextBefore, "more");
            }
          }}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchConversations(undefined, "refresh")}
              tintColor={colors.text}
              colors={[accentBg]}
            />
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
                  styles.emptyCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <MessageCircle
                  size={25}
                  strokeWidth={1.8}
                  color={colors.iconMuted}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No messages yet
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Start a conversation with any mutual Friend and share your
                favorite local spots.
              </Text>
              <Pressable
                onPress={openNewChatPicker}
                style={({ pressed }) => [
                  styles.ctaButton,
                  { backgroundColor: accentBg, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <SquarePen size={15} strokeWidth={2.2} color={accentFg} />
                <Text style={[styles.ctaText, { color: accentFg }]}>
                  New Message
                </Text>
              </Pressable>
            </View>
          }
        />
      )}

      {/* New Chat — Pick a Friend Modal */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPickerOpen(false)}
      >
        <SafeAreaView
          style={[styles.safeArea, { backgroundColor: colors.background }]}
          edges={["top", "bottom"]}
        >
          <View
            style={[styles.modalHeader, { borderBottomColor: colors.border }]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              New Message
            </Text>
            <Pressable
              onPress={() => setPickerOpen(false)}
              hitSlop={10}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <X size={18} strokeWidth={2.2} color={colors.text} />
            </Pressable>
          </View>

          {friendsLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={accentBg} />
            </View>
          ) : (
            <FlatList
              data={friends}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[
                styles.modalList,
                friends.length === 0 && styles.emptyGrow,
              ]}
              renderItem={({ item }) => {
                const isBusy = startingUserId === item.id;
                return (
                  <Pressable
                    onPress={() => handleStartChatWithFriend(item)}
                    disabled={Boolean(startingUserId)}
                    style={({ pressed }) => [
                      styles.friendRow,
                      {
                        backgroundColor: pressed
                          ? colors.surfacePressed
                          : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {item.avatar ? (
                      <Image
                        source={{ uri: item.avatar }}
                        style={styles.friendAvatar}
                      />
                    ) : (
                      <View
                        style={[
                          styles.friendAvatarFallback,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.avatarInitials,
                            { color: colors.text },
                          ]}
                        >
                          {getInitials(item.fullName, item.username)}
                        </Text>
                      </View>
                    )}

                    <View style={styles.friendMeta}>
                      <Text
                        numberOfLines={1}
                        style={[styles.name, { color: colors.text }]}
                      >
                        {item.fullName}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.handle, { color: colors.textMuted }]}
                      >
                        @{item.username}
                      </Text>
                    </View>

                    {isBusy ? (
                      <ActivityIndicator size="small" color={accentBg} />
                    ) : (
                      <Text style={[styles.chatAction, { color: accentBg }]}>
                        Chat
                      </Text>
                    )}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View style={styles.center}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    No friends to message yet
                  </Text>
                  <Text
                    style={[styles.emptySub, { color: colors.textSecondary }]}
                  >
                    Follow each other back with someone on LocalLens to become
                    Friends and start messaging.
                  </Text>
                </View>
              }
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBar: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 10 },
  searchBox: {
    height: 44,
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  avatarWrap: { position: "relative" },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: { fontSize: 16, fontWeight: "700" },
  onlineDot: {
    position: "absolute",
    right: 1,
    bottom: 1,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: "#22C55E",
    borderWidth: 2,
  },
  rowCenter: { flex: 1, minWidth: 0, gap: 4 },
  rowTopLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  nameWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4 },
  name: { flexShrink: 1, fontSize: 15, letterSpacing: -0.2 },
  time: { fontSize: 12, fontWeight: "600" },
  rowBottomLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  previewWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5 },
  preview: { flex: 1, fontSize: 13.5 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: { fontSize: 11, fontWeight: "800" },
  emptyGrow: { flexGrow: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  emptySub: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  ctaButton: {
    marginTop: 20,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ctaText: { fontSize: 14, fontWeight: "700" },
  footerLoader: { paddingVertical: 16, alignItems: "center" },
  modalHeader: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  modalList: { padding: 16, gap: 10 },
  friendRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  friendAvatar: { width: 44, height: 44, borderRadius: 22 },
  friendAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  friendMeta: { flex: 1, minWidth: 0 },
  handle: { marginTop: 1, fontSize: 12.5 },
  chatAction: { fontSize: 13.5, fontWeight: "700", paddingHorizontal: 6 },
});
