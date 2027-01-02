import { useRouter } from "expo-router";
import {
  ChevronDown,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  MessageCircle,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  AppState,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ChatMessageItem } from "@/api/chat.api";
import { useAppTheme } from "@/hooks/use-theme";
import { connectChatSocket } from "@/services/chat-socket";
import { useAuthStore } from "@/store/auth.store";
import { useChatStore } from "@/store/chat.store";

// Shared across mounted tab Navbars so a single incoming message never double-increments
const seenIncomingMessageIds = new Set<string>();
let lastUnreadSyncAt = 0;

interface NavbarProps {
  city?: string;
  loading?: boolean;
  refreshLocation?: () => Promise<void>;
}

export default function Navbar({
  city,
  loading = false,
  refreshLocation,
}: NavbarProps) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [isOpen, setIsOpen] = useState(false);

  const authState = useAuthStore((s) => s as any);
  const currentUserId: string = authState?.user?.id ?? "";
  const token: string | null = authState?.token ?? null;

  const totalUnread = useChatStore((s) => s.totalUnread);
  const refreshUnreadCount = useChatStore((s) => s.refreshUnreadCount);

  const badgeScale = useRef(new Animated.Value(1)).current;
  const prevUnreadRef = useRef(totalUnread);

  // Subtle pop animation whenever unread count increases
  useEffect(() => {
    if (totalUnread > prevUnreadRef.current && totalUnread > 0) {
      badgeScale.setValue(0.65);
      Animated.spring(badgeScale, {
        toValue: 1,
        stiffness: 420,
        damping: 14,
        useNativeDriver: true,
      }).start();
    }
    prevUnreadRef.current = totalUnread;
  }, [totalUnread, badgeScale]);

  // Connect Socket.IO and keep unread badge live in real time
  useEffect(() => {
    if (!token || !currentUserId) return;

    const now = Date.now();
    if (now - lastUnreadSyncAt > 4000) {
      lastUnreadSyncAt = now;
      refreshUnreadCount();
    }

    const socket = connectChatSocket(token);

    const handleConnect = () => {
      refreshUnreadCount();
    };

    const handleNewMessage = (payload: {
      conversationId: string;
      message: ChatMessageItem;
    }) => {
      const msg = payload?.message;
      if (!msg?.id) return;

      // Ignore our own messages
      if (msg.senderId === currentUserId) return;

      // Ignore messages if we already have this conversation open
      const activeId = useChatStore.getState().activeConversationId;
      if (activeId && activeId === payload.conversationId) return;

      // Prevent duplicate increments when multiple tabs keep Navbar mounted
      if (seenIncomingMessageIds.has(msg.id)) return;
      seenIncomingMessageIds.add(msg.id);
      if (seenIncomingMessageIds.size > 150) {
        const oldest = seenIncomingMessageIds.values().next().value;
        if (oldest) seenIncomingMessageIds.delete(oldest);
      }

      useChatStore.getState().incrementUnread(1);
    };

    socket.on("connect", handleConnect);
    socket.on("chat:new_message", handleNewMessage);

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshUnreadCount();
      }
    });

    return () => {
      socket.off("connect", handleConnect);
      socket.off("chat:new_message", handleNewMessage);
      appStateSub.remove();
    };
  }, [token, currentUserId, refreshUnreadCount]);

  const handleRefreshLocation = async () => {
    if (!refreshLocation) {
      setIsOpen(false);
      return;
    }

    await refreshLocation();
    setIsOpen(false);
  };

  const badgeLabel = totalUnread > 99 ? "99+" : String(totalUnread);

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerContent}>
        <Pressable onPress={() => router.replace("/(tabs)")} hitSlop={8}>
          <Text style={[styles.logo, { color: colors.brandLogo }]}>
            LocalLens
          </Text>
        </Pressable>

        <View style={styles.rightActions}>
          <Pressable
            onPress={() => setIsOpen(true)}
            style={({ pressed }) => [
              styles.locationPill,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <MapPin size={14} color={colors.text} strokeWidth={2.2} />

            {loading ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Text
                style={[styles.city, { color: colors.text }]}
                numberOfLines={1}
              >
                {city || "Explore"}
              </Text>
            )}

            <ChevronDown
              size={14}
              strokeWidth={2.2}
              color={colors.textSecondary}
              style={isOpen ? styles.chevronOpen : undefined}
            />
          </Pressable>

          {/* Messages Button with Live Unread Badge */}
          <Pressable
            onPress={() => router.push("/messages" as any)}
            hitSlop={6}
            accessibilityLabel={
              totalUnread > 0 ? `Messages, ${totalUnread} unread` : "Messages"
            }
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <MessageCircle size={17} color={colors.text} strokeWidth={2} />

            {totalUnread > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.unreadBadge,
                  {
                    borderColor: colors.background,
                    transform: [{ scale: badgeScale }],
                  },
                ]}
              >
                <Text allowFontScaling={false} style={styles.unreadBadgeText}>
                  {badgeLabel}
                </Text>
              </Animated.View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsOpen(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          onPress={() => setIsOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.dropdown,
              {
                top: insets.top + 58,
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.locationInfo}>
              <View
                style={[
                  styles.locationIcon,
                  { backgroundColor: colors.surface },
                ]}
              >
                <MapPin size={16} color={colors.text} strokeWidth={2} />
              </View>

              <View style={styles.locationText}>
                <Text
                  style={[styles.locationLabel, { color: colors.textMuted }]}
                >
                  Current Area
                </Text>
                <Text
                  style={[styles.locationCity, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {city || "Location not set"}
                </Text>
              </View>
            </View>

            <View
              style={[styles.divider, { backgroundColor: colors.border }]}
            />

            <Pressable
              onPress={handleRefreshLocation}
              style={({ pressed }) => [
                styles.menuItem,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : "transparent",
                },
              ]}
            >
              <LocateFixed size={17} color={colors.text} strokeWidth={1.8} />
              <Text style={[styles.menuText, { color: colors.text }]}>
                Use Current Location
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setIsOpen(false);
                router.push("/map" as any);
              }}
              style={({ pressed }) => [
                styles.menuItem,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : "transparent",
                },
              ]}
            >
              <MapIcon size={17} color={colors.text} strokeWidth={1.8} />
              <Text style={[styles.menuText, { color: colors.text }]}>
                Open Interactive Map
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 54,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 50,
  },
  headerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  logo: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  locationPill: {
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 165,
  },
  city: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  iconButton: {
    position: "relative",
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadge: {
    position: "absolute",
    top: -4,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4.5,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  modalBackdrop: {
    flex: 1,
  },
  dropdown: {
    position: "absolute",
    right: 16,
    width: 264,
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  locationText: {
    flex: 1,
    marginLeft: 10,
  },
  locationLabel: {
    fontSize: 11,
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  locationCity: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 10,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 11,
  },
  menuText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
