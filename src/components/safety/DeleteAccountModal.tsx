import { AlertTriangle, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { safetyApi } from "@/api/safety.api";
import { useAppTheme } from "@/hooks/use-theme";
import { disconnectChatSocket } from "@/services/chat-socket";
import { useChatStore } from "@/store/chat.store";

const DANGER_RED = "#DC2626";

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onDeleted: () => Promise<void> | void;
}

export default function DeleteAccountModal({
  visible,
  onClose,
  onDeleted,
}: DeleteAccountModalProps) {
  const { colors } = useAppTheme();

  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (visible) {
      setConfirmText("");
      setDeleting(false);
    }
  }, [visible]);

  const isConfirmed = confirmText.trim().toUpperCase() === "DELETE";

  const handleDelete = async () => {
    if (!isConfirmed || deleting) return;

    try {
      setDeleting(true);
      await safetyApi.deleteAccount(confirmText.trim());

      disconnectChatSocket();
      useChatStore.getState().reset();
      onClose();
      await onDeleted();
    } catch (error: any) {
      Alert.alert(
        "Could Not Delete Account",
        error?.response?.data?.message ??
          "Something went wrong. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => !deleting && onClose()}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: DANGER_RED }]}>
            Delete Account
          </Text>
          <Pressable
            onPress={onClose}
            disabled={deleting}
            hitSlop={10}
            style={[
              styles.closeBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <X size={18} strokeWidth={2.2} color={colors.text} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View
              style={[
                styles.warningBox,
                {
                  backgroundColor: "rgba(220, 38, 38, 0.08)",
                  borderColor: "rgba(220, 38, 38, 0.28)",
                },
              ]}
            >
              <AlertTriangle size={22} strokeWidth={2} color={DANGER_RED} />
              <Text style={[styles.warningTitle, { color: DANGER_RED }]}>
                This action is permanent and cannot be undone
              </Text>
              <Text
                style={[styles.warningText, { color: colors.textSecondary }]}
              >
                Deleting your LocalLens account permanently removes your
                profile, added places, reviews, collections, follows, push
                tokens, and direct messages.
              </Text>
            </View>

            <Text style={[styles.inputLabel, { color: colors.text }]}>
              Type <Text style={{ fontWeight: "800" }}>DELETE</Text> below to
              confirm
            </Text>

            <TextInput
              value={confirmText}
              onChangeText={setConfirmText}
              placeholder="DELETE"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!deleting}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: isConfirmed ? DANGER_RED : colors.border,
                  color: colors.text,
                },
              ]}
            />
          </ScrollView>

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
              onPress={handleDelete}
              disabled={!isConfirmed || deleting}
              style={({ pressed }) => [
                styles.deleteBtn,
                {
                  backgroundColor: DANGER_RED,
                  opacity: !isConfirmed || deleting ? 0.45 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.deleteText}>
                  Permanently Delete Account
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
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
  content: { padding: 16 },
  warningBox: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  warningTitle: { fontSize: 15, fontWeight: "800" },
  warningText: { fontSize: 13.5, lineHeight: 20 },
  inputLabel: {
    marginTop: 22,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 1,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    height: 48,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
