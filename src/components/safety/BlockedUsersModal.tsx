import { ShieldOff, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { safetyApi, type BlockedUserItem } from "@/api/safety.api";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface BlockedUsersModalProps {
  visible: boolean;
  onClose: () => void;
}

const getInitials = (fullName?: string, username?: string) => {
  const src = (fullName || username || "").trim();
  if (!src) return "U";
  const parts = src.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
};

export default function BlockedUsersModal({
  visible,
  onClose,
}: BlockedUsersModalProps) {
  const { colors, isDark } = useAppTheme();

  const [users, setUsers] = useState<BlockedUserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;

  const fetchBlocked = useCallback(async () => {
    try {
      setLoading(true);
      const res = await safetyApi.getBlockedUsers();
      setUsers(Array.isArray(res?.data) ? res.data : []);
    } catch (error: any) {
      console.log(
        "Blocked Users Error:",
        error?.response?.data ?? error?.message,
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      fetchBlocked();
    }
  }, [visible, fetchBlocked]);

  const handleUnblock = (user: BlockedUserItem) => {
    Alert.alert(
      `Unblock @${user.username}?`,
      "They will be able to find your profile and send you follow requests again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unblock",
          onPress: async () => {
            try {
              setUnblockingId(user.id);
              await safetyApi.unblockUser(user.id);
              setUsers((prev) => prev.filter((u) => u.id !== user.id));
            } catch (error: any) {
              Alert.alert(
                "Error",
                error?.response?.data?.message ?? "Unable to unblock user.",
              );
            } finally {
              setUnblockingId(null);
            }
          },
        },
      ],
    );
  };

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
            Blocked Users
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

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={accentBg} />
          </View>
        ) : (
          <FlatList
            data={users}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.list,
              users.length === 0 && styles.emptyGrow,
            ]}
            renderItem={({ item }) => {
              const isBusy = unblockingId === item.id;
              return (
                <View
                  style={[
                    styles.row,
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

                  <View style={styles.meta}>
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

                  <Pressable
                    onPress={() => handleUnblock(item)}
                    disabled={isBusy}
                    style={({ pressed }) => [
                      styles.unblockBtn,
                      {
                        backgroundColor: pressed
                          ? colors.surfacePressed
                          : colors.background,
                        borderColor: colors.border,
                        opacity: isBusy ? 0.5 : 1,
                      },
                    ]}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color={colors.text} />
                    ) : (
                      <Text
                        style={[styles.unblockText, { color: colors.text }]}
                      >
                        Unblock
                      </Text>
                    )}
                  </Pressable>
                </View>
              );
            }}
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
                  <ShieldOff
                    size={24}
                    strokeWidth={1.8}
                    color={colors.iconMuted}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  No blocked users
                </Text>
                <Text
                  style={[styles.emptySub, { color: colors.textSecondary }]}
                >
                  Anyone you block from their profile or chat will appear here.
                </Text>
              </View>
            }
          />
        )}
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
  list: { padding: 16, gap: 10 },
  emptyGrow: { flexGrow: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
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
  meta: { flex: 1, minWidth: 0 },
  name: { fontSize: 14.5, fontWeight: "700" },
  handle: { fontSize: 12.5, marginTop: 1 },
  unblockBtn: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  unblockText: { fontSize: 12.5, fontWeight: "700" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16.5, fontWeight: "700" },
  emptySub: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
});
