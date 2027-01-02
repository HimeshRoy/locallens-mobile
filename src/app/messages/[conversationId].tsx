import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCheck,
  MapPin,
  Send,
  MoreVertical,
  Star,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { safetyApi } from "@/api/safety.api";
import ReportModal from "@/components/safety/ReportModal";
import { chatApi, type ChatMessageItem, type ChatPeer } from "@/api/chat.api";
import { useAppTheme } from "@/hooks/use-theme";
import { connectChatSocket, getChatSocket } from "@/services/chat-socket";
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

const formatBubbleTime = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export default function ChatRoomScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const params = useLocalSearchParams<{
    conversationId: string;
    peerName?: string;
    peerUsername?: string;
    peerAvatar?: string;
  }>();

  const conversationId = String(params.conversationId ?? "");
  const authState = useAuthStore((s) => s as any);
  const currentUserId: string = authState?.user?.id ?? "";
  const token: string | null = authState?.token ?? null;

  const setActiveConversationId = useChatStore(
    (s) => s.setActiveConversationId,
  );
  const refreshUnreadCount = useChatStore((s) => s.refreshUnreadCount);

  const [peer, setPeer] = useState<ChatPeer | null>(
    params.peerName
      ? {
          id: "",
          fullName: String(params.peerName),
          username: String(params.peerUsername ?? ""),
          avatar: params.peerAvatar ? String(params.peerAvatar) : null,
          isVerified: false,
          isOnline: false,
        }
      : null,
  );
  const [canMessage, setCanMessage] = useState(true);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [peerTyping, setPeerTyping] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    type: "USER" | "MESSAGE";
    id: string;
    label: string;
  } | null>(null);

  const handleOpenChatMenu = () => {
    if (!peer?.id) return;

    Alert.alert(`@${peer.username}`, undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Report User",
        onPress: () =>
          setReportTarget({
            type: "USER",
            id: peer.id,
            label: `@${peer.username}`,
          }),
      },
      {
        text: "Block User",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            `Block @${peer.username}?`,
            "You will no longer be able to message or follow each other.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Block",
                style: "destructive",
                onPress: async () => {
                  try {
                    await safetyApi.blockUser(peer.id);
                    setCanMessage(false);
                    router.back();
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

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingEmitRef = useRef(0);
  const peerIdRef = useRef<string>("");

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    peerIdRef.current = peer?.id ?? "";
  }, [peer?.id]);

  const markReadNow = useCallback(async () => {
    if (!conversationId) return;
    try {
      await chatApi.markRead(conversationId);
      refreshUnreadCount();
    } catch {
      // ignore
    }
  }, [conversationId, refreshUnreadCount]);

  const fetchMessages = useCallback(
    async (cursor?: string) => {
      if (!conversationId) return;
      try {
        if (cursor) setLoadingMore(true);
        else setLoading(true);

        const res = await chatApi.getMessages(conversationId, cursor, 30);
        const data = res?.data;

        if (data?.conversation) {
          if (data.conversation.peer) setPeer(data.conversation.peer);
          setCanMessage(Boolean(data.conversation.canMessage));
        }

        const incoming: ChatMessageItem[] = Array.isArray(data?.items)
          ? data.items
          : [];

        if (cursor) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            return [...prev, ...incoming.filter((m) => !seen.has(m.id))];
          });
        } else {
          setMessages(incoming);
        }

        setNextCursor(data?.nextCursor ?? null);
        setHasMore(Boolean(data?.hasMore));
      } catch (error: any) {
        console.log(
          "Chat Load Error:",
          error?.response?.data ?? error?.message,
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [conversationId],
  );

  useEffect(() => {
    setActiveConversationId(conversationId);
    fetchMessages().then(() => markReadNow());

    return () => {
      setActiveConversationId(null);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      const sock = getChatSocket();
      if (sock && peerIdRef.current) {
        sock.emit("chat:typing", {
          conversationId,
          recipientId: peerIdRef.current,
          isTyping: false,
        });
      }
    };
  }, [conversationId, fetchMessages, markReadNow, setActiveConversationId]);

  // Real-time Socket.IO listeners
  useEffect(() => {
    if (!token || !conversationId) return;
    const socket = connectChatSocket(token);

    const handleNewMessage = (payload: {
      conversationId: string;
      message: ChatMessageItem;
    }) => {
      if (payload.conversationId !== conversationId) return;

      setMessages((prev) => {
        if (prev.some((m) => m.id === payload.message.id)) return prev;
        return [payload.message, ...prev];
      });

      if (payload.message.senderId !== currentUserId) {
        setPeerTyping(false);
        markReadNow();
      }
    };

    const handleRead = (payload: {
      conversationId: string;
      readBy: string;
      readAt: string;
    }) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.senderId === currentUserId && !m.readAt
            ? { ...m, readAt: payload.readAt }
            : m,
        ),
      );
    };

    const handleTyping = (payload: {
      conversationId: string;
      userId: string;
      isTyping: boolean;
    }) => {
      if (
        payload.conversationId !== conversationId ||
        payload.userId === currentUserId
      ) {
        return;
      }
      setPeerTyping(Boolean(payload.isTyping));
    };

    const handleDeleted = (payload: {
      conversationId: string;
      messageId: string;
    }) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === payload.messageId
            ? {
                ...m,
                isDeletedForEveryone: true,
                text: "",
                sharedPlace: null,
              }
            : m,
        ),
      );
    };

    socket.on("chat:new_message", handleNewMessage);
    socket.on("chat:read", handleRead);
    socket.on("chat:typing", handleTyping);
    socket.on("chat:message_deleted", handleDeleted);

    return () => {
      socket.off("chat:new_message", handleNewMessage);
      socket.off("chat:read", handleRead);
      socket.off("chat:typing", handleTyping);
      socket.off("chat:message_deleted", handleDeleted);
    };
  }, [token, conversationId, currentUserId, markReadNow]);

  const emitTyping = (isTyping: boolean) => {
    const sock = getChatSocket();
    if (!sock || !peerIdRef.current) return;
    sock.emit("chat:typing", {
      conversationId,
      recipientId: peerIdRef.current,
      isTyping,
    });
  };

  const handleDraftChange = (text: string) => {
    setDraft(text);

    const now = Date.now();
    if (text.trim().length > 0 && now - lastTypingEmitRef.current > 1800) {
      lastTypingEmitRef.current = now;
      emitTyping(true);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitTyping(false);
    }, 2400);
  };

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending || !canMessage) return;

    setDraft("");
    emitTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      setSending(true);
      const res = await chatApi.sendMessage(conversationId, {
        type: "TEXT",
        text,
      });

      const created: ChatMessageItem | undefined = res?.data?.message;
      if (created) {
        setMessages((prev) =>
          prev.some((m) => m.id === created.id) ? prev : [created, ...prev],
        );
      }
    } catch (error: any) {
      setDraft(text);
      Alert.alert(
        "Message Not Sent",
        error?.response?.data?.message ?? "Unable to send message right now.",
      );
    } finally {
      setSending(false);
    }
  };

  const handleLongPressMessage = (item: ChatMessageItem) => {
    if (item.isDeletedForEveryone) return;
    const isMine = item.senderId === currentUserId;

    const buttons: any[] = [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete for me",
        onPress: async () => {
          try {
            await chatApi.deleteMessage(conversationId, item.id, "me");
            setMessages((prev) => prev.filter((m) => m.id !== item.id));
          } catch {
            Alert.alert("Error", "Unable to delete message.");
          }
        },
      },
    ];

    if (!isMine) {
      buttons.push({
        text: "Report message",
        style: "destructive",
        onPress: () =>
          setReportTarget({
            type: "MESSAGE",
            id: item.id,
            label: "this message",
          }),
      });
    }

    if (isMine) {
      buttons.push({
        text: "Unsend for everyone",
        style: "destructive",
        onPress: async () => {
          try {
            await chatApi.deleteMessage(conversationId, item.id, "everyone");
            setMessages((prev) =>
              prev.map((m) =>
                m.id === item.id
                  ? {
                      ...m,
                      isDeletedForEveryone: true,
                      text: "",
                      sharedPlace: null,
                    }
                  : m,
              ),
            );
          } catch {
            Alert.alert("Error", "Unable to unsend message.");
          }
        },
      });
    }

    Alert.alert("Message Options", undefined, buttons);
  };

  const renderMessageItem = ({ item }: { item: ChatMessageItem }) => {
    const isMine = item.senderId === currentUserId;
    const bubbleBg = isMine ? accentBg : colors.surface;
    const bubbleText = isMine ? accentFg : colors.text;
    const metaColor = isMine
      ? isDark
        ? "rgba(10,10,10,0.62)"
        : "rgba(255,255,255,0.75)"
      : colors.textMuted;

    return (
      <View
        style={[styles.msgRow, isMine ? styles.msgRowRight : styles.msgRowLeft]}
      >
        <Pressable
          onLongPress={() => handleLongPressMessage(item)}
          delayLongPress={260}
          style={[
            styles.bubble,
            isMine ? styles.bubbleMine : styles.bubblePeer,
            {
              backgroundColor: item.isDeletedForEveryone
                ? colors.surface
                : bubbleBg,
              borderColor:
                isMine && !item.isDeletedForEveryone ? accentBg : colors.border,
            },
          ]}
        >
          {item.isDeletedForEveryone ? (
            <Text style={[styles.unsentText, { color: colors.textMuted }]}>
              Message unsent
            </Text>
          ) : (
            <>
              {/* Shared LocalLens Place Card */}
              {item.type === "PLACE" && item.sharedPlace ? (
                <Pressable
                  onPress={() =>
                    router.push(`/places/${item.sharedPlace!.slug}` as any)
                  }
                  style={[
                    styles.placeCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {item.sharedPlace.coverImage ? (
                    <Image
                      source={{ uri: item.sharedPlace.coverImage }}
                      style={styles.placeCover}
                    />
                  ) : null}
                  <View style={styles.placeInfo}>
                    <Text
                      numberOfLines={1}
                      style={[styles.placeName, { color: colors.text }]}
                    >
                      {item.sharedPlace.name}
                    </Text>
                    <View style={styles.placeMetaRow}>
                      <MapPin
                        size={11}
                        strokeWidth={2}
                        color={colors.textMuted}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.placeMetaText,
                          { color: colors.textMuted },
                        ]}
                      >
                        {item.sharedPlace.city ||
                          item.sharedPlace.categoryName ||
                          "LocalLens Spot"}
                      </Text>
                      {item.sharedPlace.averageRating > 0 ? (
                        <View style={styles.ratingInline}>
                          <Star size={11} fill={accentBg} color={accentBg} />
                          <Text
                            style={[
                              styles.placeMetaText,
                              { color: colors.text, fontWeight: "700" },
                            ]}
                          >
                            {item.sharedPlace.averageRating.toFixed(1)}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              ) : null}

              {item.text ? (
                <Text style={[styles.msgText, { color: bubbleText }]}>
                  {item.text}
                </Text>
              ) : null}

              <View style={styles.msgFooter}>
                <Text style={[styles.msgTime, { color: metaColor }]}>
                  {formatBubbleTime(item.createdAt)}
                </Text>
                {isMine ? (
                  item.readAt ? (
                    <CheckCheck size={13} strokeWidth={2.3} color={metaColor} />
                  ) : (
                    <Check size={13} strokeWidth={2.3} color={metaColor} />
                  )
                ) : null}
              </View>
            </>
          )}
        </Pressable>
      </View>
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

      {/* Chat Top Bar */}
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
            styles.backBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={18} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={() =>
            peer?.username && router.push(`/users/${peer.username}` as any)
          }
          style={styles.peerHeader}
        >
          <View style={styles.avatarWrap}>
            {peer?.avatar ? (
              <Image
                source={{ uri: peer.avatar }}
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
                  {getInitials(peer?.fullName, peer?.username)}
                </Text>
              </View>
            )}
            {peer?.isOnline ? (
              <View
                style={[styles.onlineDot, { borderColor: colors.background }]}
              />
            ) : null}
          </View>

          <View style={styles.peerMeta}>
            <View style={styles.peerNameRow}>
              <Text
                numberOfLines={1}
                style={[styles.peerName, { color: colors.text }]}
              >
                {peer?.fullName ?? "Chat"}
              </Text>
              {peer?.isVerified ? (
                <BadgeCheck size={14} strokeWidth={2.2} color={accentBg} />
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.peerStatus,
                {
                  color: peerTyping
                    ? accentBg
                    : peer?.isOnline
                      ? "#22C55E"
                      : colors.textMuted,
                },
              ]}
            >
              {peerTyping
                ? "typing..."
                : peer?.isOnline
                  ? "Active now"
                  : peer?.username
                    ? `@${peer.username}`
                    : ""}
            </Text>
          </View>
        </Pressable>
        {peer?.id ? (
          <Pressable
            onPress={handleOpenChatMenu}
            hitSlop={10}
            accessibilityLabel="Chat options"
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
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {/* Messages List (Inverted: index 0 is newest) */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={accentBg} />
          </View>
        ) : (
          <FlatList
            data={messages}
            inverted
            keyExtractor={(item) => item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onEndReached={() => {
              if (!loading && !loadingMore && hasMore && nextCursor) {
                fetchMessages(nextCursor);
              }
            }}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              loadingMore ? (
                <View style={styles.loaderTop}>
                  <ActivityIndicator size="small" color={accentBg} />
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Text style={[styles.emptyChatTitle, { color: colors.text }]}>
                  Say hi to {peer?.fullName ?? "your friend"}
                </Text>
                <Text
                  style={[styles.emptyChatSub, { color: colors.textMuted }]}
                >
                  Messages are private between you two.
                </Text>
              </View>
            }
          />
        )}

        {/* Composer or Non-Friends Lock Banner */}
        {canMessage ? (
          <View
            style={[
              styles.composerBar,
              {
                backgroundColor: colors.background,
                borderTopColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.inputWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <TextInput
                value={draft}
                onChangeText={handleDraftChange}
                placeholder="Message..."
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={2000}
                style={[styles.input, { color: colors.text }]}
              />
            </View>

            <Pressable
              onPress={handleSend}
              disabled={!draft.trim() || sending}
              style={({ pressed }) => [
                styles.sendBtn,
                {
                  backgroundColor: accentBg,
                  opacity: !draft.trim() || sending ? 0.4 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {sending ? (
                <ActivityIndicator size="small" color={accentFg} />
              ) : (
                <Send size={17} strokeWidth={2.2} color={accentFg} />
              )}
            </Pressable>
          </View>
        ) : (
          <View
            style={[
              styles.lockedBar,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.lockedText, { color: colors.textSecondary }]}>
              Follow each other back to continue messaging.
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
      <ReportModal
        visible={Boolean(reportTarget)}
        targetType={reportTarget?.type ?? "MESSAGE"}
        targetId={reportTarget?.id ?? ""}
        targetLabel={reportTarget?.label}
        onClose={() => setReportTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    height: 58,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  peerHeader: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarWrap: { position: "relative" },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: { fontSize: 13.5, fontWeight: "700" },
  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: "#22C55E",
    borderWidth: 2,
  },
  peerMeta: { flex: 1, minWidth: 0 },
  peerNameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  peerName: { flexShrink: 1, fontSize: 15, fontWeight: "700" },
  peerStatus: { fontSize: 12, fontWeight: "600", marginTop: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  messagesList: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 8,
  },
  loaderTop: { paddingVertical: 12, alignItems: "center" },
  emptyChat: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyChatTitle: { fontSize: 16, fontWeight: "700" },
  emptyChatSub: { marginTop: 4, fontSize: 13, textAlign: "center" },
  msgRow: { flexDirection: "row", width: "100%" },
  msgRowRight: { justifyContent: "flex-end" },
  msgRowLeft: { justifyContent: "flex-start" },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 5,
  },
  bubbleMine: { borderBottomRightRadius: 5 },
  bubblePeer: { borderBottomLeftRadius: 5 },
  msgText: { fontSize: 15, lineHeight: 21 },
  unsentText: { fontSize: 13.5, fontStyle: "italic" },
  msgFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  msgTime: { fontSize: 10.5, fontWeight: "600" },
  placeCard: {
    width: 224,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginBottom: 2,
  },
  placeCover: { width: "100%", height: 112 },
  placeInfo: { padding: 9, gap: 4 },
  placeName: { fontSize: 13.5, fontWeight: "700" },
  placeMetaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  placeMetaText: { fontSize: 11.5, flexShrink: 1 },
  ratingInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginLeft: "auto",
  },
  composerBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputWrap: {
    flex: 1,
    minHeight: 44,
    maxHeight: 116,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 15,
    paddingVertical: Platform.OS === "ios" ? 10 : 6,
    justifyContent: "center",
  },
  input: {
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 0,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  lockedBar: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  lockedText: { fontSize: 13, fontWeight: "600", textAlign: "center" },
});
