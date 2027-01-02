import {
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Conversation } from "@/api/conversation.api";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface ConversationSheetProps {
  visible: boolean;
  conversations: Conversation[];
  activeConversationId?: string;
  onClose: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

const getStartOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const getConversationDate = (conversation: any): Date | null => {
  const raw = conversation?.updatedAt ?? conversation?.createdAt;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatChatTime = (date: Date | null) => {
  if (!date) return "";
  const todayStart = getStartOfDay(new Date());
  const dateStart = getStartOfDay(date);
  if (dateStart >= todayStart) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function ConversationSheet({
  visible,
  conversations,
  activeConversationId,
  onClose,
  onNewChat,
  onSelect,
  onDelete,
}: ConversationSheetProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      (c.title ?? "").toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const sections = useMemo(() => {
    const today: Conversation[] = [];
    const yesterday: Conversation[] = [];
    const thisWeek: Conversation[] = [];
    const older: Conversation[] = [];
    const recent: Conversation[] = [];

    const todayStart = getStartOfDay(new Date());
    const dayMs = 1000 * 60 * 60 * 24;

    filtered.forEach((conversation) => {
      const date = getConversationDate(conversation);
      if (!date) {
        recent.push(conversation);
        return;
      }

      const dayDiff = Math.round((todayStart - getStartOfDay(date)) / dayMs);

      if (dayDiff <= 0) {
        today.push(conversation);
      } else if (dayDiff === 1) {
        yesterday.push(conversation);
      } else if (dayDiff <= 7) {
        thisWeek.push(conversation);
      } else {
        older.push(conversation);
      }
    });

    return [
      { title: "TODAY", items: today },
      { title: "YESTERDAY", items: yesterday },
      { title: "THIS WEEK", items: thisWeek },
      { title: "RECENT", items: recent },
      { title: "OLDER", items: older },
    ].filter((s) => s.items.length > 0);
  }, [filtered]);

  const handleConfirmDelete = (conversation: Conversation) => {
    Alert.alert(
      "Delete Conversation",
      `Remove "${conversation.title || "this chat"}" from your history?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => onDelete(conversation.id),
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 22),
            },
          ]}
        >
          <View
            style={[styles.handle, { backgroundColor: colors.borderStrong }]}
          />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <View
                style={[
                  styles.logoBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Sparkles size={16} strokeWidth={2.2} color={accentBg} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  Conversations
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  {conversations.length}{" "}
                  {conversations.length === 1 ? "saved chat" : "saved chats"}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => {
                  setSearch("");
                  onNewChat();
                }}
                style={({ pressed }) => [
                  styles.newPill,
                  {
                    backgroundColor: accentBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Plus size={15} strokeWidth={2.5} color={accentFg} />
                <Text style={[styles.newPillText, { color: accentFg }]}>
                  New
                </Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                hitSlop={10}
                accessibilityLabel="Close history"
                style={({ pressed }) => [
                  styles.closeBtn,
                  {
                    backgroundColor: pressed
                      ? colors.surfacePressed
                      : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <X size={17} strokeWidth={2.2} color={colors.text} />
              </Pressable>
            </View>
          </View>

          {/* Search Bar */}
          {conversations.length > 3 ? (
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Search size={15} strokeWidth={2} color={colors.iconMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search past chats..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {search.length > 0 ? (
                <Pressable onPress={() => setSearch("")} hitSlop={8}>
                  <X size={15} strokeWidth={2.2} color={colors.iconMuted} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* Conversation List */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
          >
            {sections.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  {section.title}
                </Text>

                <View
                  style={[
                    styles.groupCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {section.items.map((conversation, index) => {
                    const active = activeConversationId === conversation.id;
                    const isLast = index === section.items.length - 1;
                    const timeLabel = formatChatTime(
                      getConversationDate(conversation),
                    );

                    return (
                      <View key={conversation.id}>
                        <View
                          style={[
                            styles.row,
                            active && {
                              backgroundColor: isDark
                                ? "rgba(255, 255, 255, 0.08)"
                                : "rgba(29, 78, 216, 0.07)",
                            },
                          ]}
                        >
                          <Pressable
                            onPress={() => {
                              setSearch("");
                              onSelect(conversation.id);
                            }}
                            style={styles.rowMain}
                          >
                            <View
                              style={[
                                styles.rowIconBox,
                                {
                                  backgroundColor: colors.background,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <MessageSquare
                                size={15}
                                strokeWidth={active ? 2.2 : 1.9}
                                color={active ? accentBg : colors.iconMuted}
                              />
                            </View>

                            <View style={styles.rowTextWrap}>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.rowTitle,
                                  {
                                    color: active ? accentBg : colors.text,
                                    fontWeight: active ? "700" : "600",
                                  },
                                ]}
                              >
                                {conversation.title || "Untitled conversation"}
                              </Text>
                              {timeLabel ? (
                                <Text
                                  style={[
                                    styles.rowTime,
                                    { color: colors.textMuted },
                                  ]}
                                >
                                  {timeLabel}
                                </Text>
                              ) : null}
                            </View>
                          </Pressable>

                          <Pressable
                            onPress={() => handleConfirmDelete(conversation)}
                            hitSlop={8}
                            accessibilityLabel="Delete conversation"
                            style={({ pressed }) => [
                              styles.deleteBtn,
                              pressed && { opacity: 0.6 },
                            ]}
                          >
                            <Trash2
                              size={16}
                              strokeWidth={1.9}
                              color={colors.iconMuted}
                            />
                          </Pressable>
                        </View>

                        {!isLast ? (
                          <View
                            style={[
                              styles.divider,
                              { backgroundColor: colors.border },
                            ]}
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}

            {sections.length === 0 ? (
              <View style={styles.empty}>
                <View
                  style={[
                    styles.emptyCircle,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <MessageSquare
                    size={22}
                    strokeWidth={1.7}
                    color={colors.iconMuted}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {search.trim()
                    ? "No matching chats"
                    : "No conversations yet"}
                </Text>
                <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                  {search.trim()
                    ? "Try a different keyword."
                    : "Start asking LocalLens AI to discover great spots nearby."}
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.52)",
  },
  sheet: {
    maxHeight: "82%",
    minHeight: 300,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17.5,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 1,
    fontSize: 12,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  newPill: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  newPillText: {
    fontSize: 13,
    fontWeight: "700",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    height: 42,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 13.5,
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  list: {
    paddingBottom: 16,
  },
  section: {
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  rowIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontSize: 14,
  },
  rowTime: {
    marginTop: 2,
    fontSize: 11,
  },
  deleteBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 57,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 42,
    paddingHorizontal: 24,
  },
  emptyCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: "700",
  },
  emptySub: {
    marginTop: 5,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
});
