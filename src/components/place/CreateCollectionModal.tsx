import { AlertCircle, Lock, X } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";
import { useCreateCollection } from "@/hooks/useCreateCollection";

const BRAND_BLUE = "#1D4ED8";

interface CreateCollectionModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateCollectionModal({
  visible,
  onClose,
  onCreated,
}: CreateCollectionModalProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const createCollection = useCreateCollection();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [focusedField, setFocusedField] = useState<"name" | "desc" | null>(
    null,
  );
  const [error, setError] = useState("");

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const resetForm = () => {
    setName("");
    setDescription("");
    setIsPrivate(false);
    setError("");
  };

  const handleClose = () => {
    if (createCollection.isPending) return;
    resetForm();
    onClose();
  };

  const handleCreate = () => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Collection name is required.");
      return;
    }

    if (trimmedName.length > 50) {
      setError("Collection name cannot exceed 50 characters.");
      return;
    }

    setError("");

    createCollection.mutate(
      {
        name: trimmedName,
        description: description.trim() || undefined,
        isPrivate,
      },
      {
        onSuccess: () => {
          resetForm();
          onCreated();
        },
        onError: (err: any) => {
          setError(
            err?.response?.data?.message ||
              "Couldn't create the collection. Please try again.",
          );
        },
      },
    );
  };

  const canSubmit = name.trim().length > 0 && !createCollection.isPending;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} />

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

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.text }]}>
                New Collection
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Organize places you want to revisit
              </Text>
            </View>

            <Pressable
              onPress={handleClose}
              disabled={createCollection.isPending}
              hitSlop={10}
              accessibilityLabel="Close"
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
              <X size={18} strokeWidth={2.2} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Collection name
                </Text>
                <Text style={[styles.counter, { color: colors.textMuted }]}>
                  {name.length}/50
                </Text>
              </View>

              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  if (error) setError("");
                }}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField(null)}
                placeholder="Enter collection name"
                placeholderTextColor={colors.textMuted}
                maxLength={50}
                autoCapitalize="sentences"
                editable={!createCollection.isPending}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor:
                      focusedField === "name" ? accentBg : colors.border,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Description
                </Text>
                <Text style={[styles.counter, { color: colors.textMuted }]}>
                  {description.length}/200
                </Text>
              </View>

              <TextInput
                value={description}
                onChangeText={setDescription}
                onFocus={() => setFocusedField("desc")}
                onBlur={() => setFocusedField(null)}
                placeholder="Add an optional description"
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={200}
                textAlignVertical="top"
                editable={!createCollection.isPending}
                style={[
                  styles.input,
                  styles.descInput,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor:
                      focusedField === "desc" ? accentBg : colors.border,
                  },
                ]}
              />
            </View>

            <Pressable
              onPress={() => setIsPrivate((prev) => !prev)}
              disabled={createCollection.isPending}
              style={[
                styles.privacyRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.privacyIcon,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Lock size={16} strokeWidth={2} color={colors.icon} />
              </View>

              <View style={styles.privacyBody}>
                <Text style={[styles.privacyTitle, { color: colors.text }]}>
                  Private Collection
                </Text>
                <Text style={[styles.privacySub, { color: colors.textMuted }]}>
                  Only visible to you
                </Text>
              </View>

              <View
                style={[
                  styles.switchTrack,
                  {
                    backgroundColor: isPrivate
                      ? accentBg
                      : isDark
                        ? colors.borderStrong
                        : "#D4D4D8",
                  },
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    {
                      backgroundColor: isPrivate ? accentFg : "#FFFFFF",
                      alignSelf: isPrivate ? "flex-end" : "flex-start",
                    },
                  ]}
                />
              </View>
            </Pressable>

            {error ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.dangerSubtle },
                ]}
              >
                <AlertCircle size={15} strokeWidth={2} color={colors.danger} />
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleCreate}
              disabled={!canSubmit}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: accentBg,
                  opacity: !canSubmit ? 0.4 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {createCollection.isPending ? (
                <ActivityIndicator size="small" color={accentFg} />
              ) : (
                <Text style={[styles.submitText, { color: accentFg }]}>
                  Create Collection
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.52)",
  },
  sheet: {
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 3,
    fontSize: 13,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  form: {
    marginTop: 20,
    gap: 16,
  },
  field: {
    gap: 7,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  counter: {
    fontSize: 11,
    fontWeight: "500",
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 15,
  },
  descInput: {
    minHeight: 88,
    paddingTop: 12,
    paddingBottom: 12,
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  privacyIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  privacyBody: {
    flex: 1,
  },
  privacyTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  privacySub: {
    marginTop: 1,
    fontSize: 12,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    padding: 3,
    justifyContent: "center",
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "500",
  },
  submitBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
