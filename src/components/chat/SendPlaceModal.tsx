import { Check, MapPin, Search, Send, Share2, X } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { chatApi } from "@/api/chat.api";
import { followApi, type FollowUserCard } from "@/api/follow.api";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";

const BRAND_BLUE = "#1D4ED8";

interface SendPlaceModalProps {
  visible: boolean;
  place: {
    id: string;
    name: string;
    city?: string;
    coverImage?: string | null;
    images?: { imageUrl: string }[];
  };
  onClose: () => void;
  onExternalShare: () => void;
}

const getInitials = (fullName?: string, username?: string) => {
  const src = (fullName || username || "").trim();
  if (!src) return "U";
  const parts = src.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
};

export default function SendPlaceModal({
  visible,
  place,
  onClose,
  onExternalShare,
}: SendPlaceModalProps) {
  const { colors, isDark } = useAppTheme();
  const currentUserId: string = useAuthStore((s) => (s as any)?.user?.id ?? "");

  const [friends, setFriends] = useState<FollowUserCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    if (!visible || !currentUserId) return;

    let active = true;
    setSearch("");
    setNote("");
    setSentIds({});
    setLoading(true);

    followApi
      .getFriends(currentUserId, undefined, 50)
      .then((res) => {
        if (active) {
          setFriends(Array.isArray(res?.data?.items) ? res.data.items : []);
        }
      })
      .catch(() => {
        if (active) setFriends([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [visible, currentUserId, place.id]);

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.fullName.toLowerCase().includes(q) ||
        f.username.toLowerCase().includes(q),
    );
  }, [friends, search]);

  const handleSendToFriend = async (friend: FollowUserCard) => {
    if (sendingTo || sentIds[friend.id]) return;

    try {
      setSendingTo(friend.id);
      const convRes = await chatApi.startConversation(friend.id);
      const convId = convRes?.data?.id;
      if (!convId) {
        throw new Error("Could not open conversation.");
      }

      await chatApi.sendMessage(convId, {
        type: "PLACE",
        placeId: place.id,
        ...(note.trim() ? { text: note.trim() } : {}),
      });

      setSentIds((prev) => ({ ...prev, [friend.id]: true }));
    } catch (error: any) {
      Alert.alert(
        "Unable to Send",
        error?.response?.data?.message ??
          "Could not share this place right now.",
      );
    } finally {
      setSendingTo(null);
    }
  };

  const previewThumb = place.coverImage || place.images?.[0]?.imageUrl || null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>
            Send to Friends
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={[
              styles.closeBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <X size={18} strokeWidth={2.2} color={colors.text} />
          </Pressable>
        </View>

        {/* Place Preview + Optional Note */}
        <View
          style={[
            styles.placeStrip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {previewThumb ? (
            <Image source={{ uri: previewThumb }} style={styles.thumb} />
          ) : (
            <View
              style={[
                styles.thumbFallback,
                { backgroundColor: colors.background },
              ]}
            >
              <MapPin size={18} color={colors.iconMuted} />
            </View>
          )}

          <View style={styles.placeMeta}>
            <Text
              numberOfLines={1}
              style={[styles.placeName, { color: colors.text }]}
            >
              {place.name}
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Write a message..."
              placeholderTextColor={colors.textMuted}
              maxLength={240}
              style={[styles.noteInput, { color: colors.text }]}
            />
          </View>
        </View>

        {/* Search Friends */}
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
              placeholder="Search friends..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.searchInput, { color: colors.text }]}
            />
          </View>
        </View>

        {/* Friends List */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={accentBg} />
          </View>
        ) : (
          <FlatList
            data={filteredFriends}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.list,
              filteredFriends.length === 0 && styles.emptyGrow,
            ]}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isSending = sendingTo === item.id;
              const isSent = Boolean(sentIds[item.id]);

              return (
                <View
                  style={[
                    styles.friendRow,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {item.avatar ? (
                    <Image
                      source={{ uri: item.avatar }}
                      style={styles.avatar}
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
                      <Text style={[styles.initials, { color: colors.text }]}>
                        {getInitials(item.fullName, item.username)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.friendInfo}>
                    <Text
                      numberOfLines={1}
                      style={[styles.friendName, { color: colors.text }]}
                    >
                      {item.fullName}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.friendHandle, { color: colors.textMuted }]}
                    >
                      @{item.username}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => handleSendToFriend(item)}
                    disabled={isSending || isSent}
                    style={[
                      styles.sendBtn,
                      {
                        backgroundColor: isSent ? colors.background : accentBg,
                        borderColor: isSent ? colors.border : accentBg,
                        opacity: isSending ? 0.6 : 1,
                      },
                    ]}
                  >
                    {isSending ? (
                      <ActivityIndicator size="small" color={accentFg} />
                    ) : isSent ? (
                      <>
                        <Check
                          size={14}
                          strokeWidth={2.5}
                          color={colors.text}
                        />
                        <Text
                          style={[styles.sendBtnText, { color: colors.text }]}
                        >
                          Sent
                        </Text>
                      </>
                    ) : (
                      <>
                        <Send size={13} strokeWidth={2.3} color={accentFg} />
                        <Text style={[styles.sendBtnText, { color: accentFg }]}>
                          Send
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  No friends yet
                </Text>
                <Text
                  style={[styles.emptySub, { color: colors.textSecondary }]}
                >
                  Follow each other back to send places directly in chat, or
                  share externally below.
                </Text>
              </View>
            }
          />
        )}

        {/* External System Share Fallback */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => {
              onClose();
              setTimeout(onExternalShare, 220);
            }}
            style={({ pressed }) => [
              styles.externalBtn,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Share2 size={16} strokeWidth={2} color={colors.text} />
            <Text style={[styles.externalText, { color: colors.text }]}>
              Share via other apps
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 16.5, fontWeight: "800", letterSpacing: -0.3 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  placeStrip: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 10,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  thumb: { width: 48, height: 48, borderRadius: 10 },
  thumbFallback: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  placeMeta: { flex: 1, minWidth: 0, gap: 3 },
  placeName: { fontSize: 14, fontWeight: "700" },
  noteInput: {
    fontSize: 13.5,
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  searchWrap: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  searchBox: {
    height: 42,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 14,
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  list: { padding: 16, gap: 9 },
  emptyGrow: { flexGrow: 1 },
  friendRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 11,
  },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  avatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 14, fontWeight: "700" },
  friendInfo: { flex: 1, minWidth: 0 },
  friendName: { fontSize: 14.5, fontWeight: "700" },
  friendHandle: { fontSize: 12, marginTop: 1 },
  sendBtn: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  sendBtnText: { fontSize: 12.5, fontWeight: "700" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700" },
  emptySub: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  externalBtn: {
    height: 46,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  externalText: { fontSize: 14, fontWeight: "700" },
});
