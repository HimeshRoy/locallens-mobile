import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Folder,
  Globe2,
  Lock,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";
import { useCollection } from "@/hooks/useCollection";
import { useDeleteCollection } from "@/hooks/useDeleteCollection";
import { useUpdateCollection } from "@/hooks/useUpdateCollection";

const BRAND_BLUE = "#1D4ED8";
const QUICK_EMOJIS = ["📍", "☕", "🍜", "🌄", "✨", "❤️", "🏖️", "🌃"];

const showFeedback = (message: string) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  }
};

export default function EditCollectionPage() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const { id } = useLocalSearchParams<{ id: string }>();
  const collectionId = Array.isArray(id) ? id[0] : id;

  const { data, isLoading, isError, refetch } = useCollection(collectionId);
  const updateCollection = useUpdateCollection();
  const deleteCollection = useDeleteCollection();

  const collection = data?.data;

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [focusedField, setFocusedField] = useState<
    "name" | "emoji" | "description" | null
  >(null);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    if (!collection) return;

    setName(collection.name ?? "");
    setEmoji(collection.emoji ?? "");
    setDescription(collection.description ?? "");
    setIsPrivate(Boolean(collection.isPrivate));
  }, [collection]);

  const saving = updateCollection.isPending;
  const deleting = deleteCollection.isPending;

  const hasChanges =
    name !== (collection?.name ?? "") ||
    emoji !== (collection?.emoji ?? "") ||
    description !== (collection?.description ?? "") ||
    isPrivate !== Boolean(collection?.isPrivate);

  const canSave = hasChanges && name.trim().length >= 2 && !saving && !deleting;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(`/collections/${collectionId}` as any);
    }
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const trimmedEmoji = emoji.trim();
    const trimmedDescription = description.trim();

    if (trimmedName.length < 2) {
      Alert.alert(
        "Invalid name",
        "Collection name must be at least 2 characters.",
      );
      return;
    }

    if (trimmedName.length > 50) {
      Alert.alert(
        "Invalid name",
        "Collection name cannot exceed 50 characters.",
      );
      return;
    }

    if (trimmedEmoji.length > 10) {
      Alert.alert(
        "Invalid icon",
        "Collection icon cannot exceed 10 characters.",
      );
      return;
    }

    if (trimmedDescription.length > 300) {
      Alert.alert(
        "Invalid description",
        "Description cannot exceed 300 characters.",
      );
      return;
    }

    updateCollection.mutate(
      {
        collectionId,
        payload: {
          name: trimmedName,
          emoji: trimmedEmoji || undefined,
          description: trimmedDescription || undefined,
          isPrivate,
        },
      },
      {
        onSuccess: () => {
          showFeedback("Collection updated.");
          router.replace(`/collections/${collectionId}` as any);
        },
        onError: (error: any) => {
          const message =
            error?.response?.data?.message ||
            "Unable to update collection. Please try again.";
          Alert.alert("Update Failed", message);
        },
      },
    );
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Collection",
      `Delete "${collection?.name}"? All saved links inside this collection will be removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteCollection.mutate(collectionId, {
              onSuccess: () => {
                showFeedback("Collection deleted.");
                router.replace("/(tabs)/profile" as any);
              },
              onError: (error: any) => {
                const message =
                  error?.response?.data?.message ||
                  "Unable to delete collection. Please try again.";
                Alert.alert("Delete Failed", message);
              },
            });
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Edit Collection
          </Text>
          <View style={styles.topSpacer} />
        </View>

        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading collection...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !collection) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Edit Collection
          </Text>
          <View style={styles.topSpacer} />
        </View>

        <View style={styles.center}>
          <View
            style={[
              styles.stateIconCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Folder size={26} strokeWidth={1.7} color={colors.iconMuted} />
          </View>
          <Text style={[styles.stateTitle, { color: colors.text }]}>
            Unable to load collection
          </Text>
          <Text style={[styles.stateSubtitle, { color: colors.textSecondary }]}>
            This collection could not be found or you do not have access to it.
          </Text>

          <View style={styles.stateActions}>
            <Pressable
              onPress={() => refetch?.()}
              style={({ pressed }) => [
                styles.primaryPill,
                { backgroundColor: accentBg, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <RefreshCw size={15} strokeWidth={2.2} color={accentFg} />
              <Text style={[styles.primaryPillText, { color: accentFg }]}>
                Try Again
              </Text>
            </Pressable>

            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [
                styles.secondaryPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryPillText, { color: colors.text }]}>
                Go Back
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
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
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text style={[styles.topTitle, { color: colors.text }]}>
          Edit Collection
        </Text>

        <View style={styles.topSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Live Preview Card */}
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.previewIcon,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              {emoji.trim() ? (
                <Text style={styles.previewEmoji}>{emoji.trim()}</Text>
              ) : (
                <Folder size={22} strokeWidth={1.9} color={accentBg} />
              )}
            </View>

            <View style={styles.flex}>
              <Text
                numberOfLines={1}
                style={[styles.previewName, { color: colors.text }]}
              >
                {name.trim() || "Untitled Collection"}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.previewDesc, { color: colors.textMuted }]}
              >
                {description.trim() || "No description added"}
              </Text>
            </View>

            <View
              style={[
                styles.previewBadge,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              {isPrivate ? (
                <Lock size={11} strokeWidth={2.2} color={colors.textMuted} />
              ) : (
                <Globe2 size={11} strokeWidth={2.2} color={colors.textMuted} />
              )}
              <Text
                style={[
                  styles.previewBadgeText,
                  { color: colors.textSecondary },
                ]}
              >
                {isPrivate ? "Private" : "Public"}
              </Text>
            </View>
          </View>

          {/* Details Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              DETAILS
            </Text>

            <View style={styles.fields}>
              {/* Collection Name */}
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
                  onChangeText={setName}
                  onFocus={() => setFocusedField("name")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter collection name"
                  placeholderTextColor={colors.textMuted}
                  maxLength={50}
                  autoCapitalize="sentences"
                  editable={!saving && !deleting}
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

              {/* Collection Icon / Emoji */}
              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Icon
                  </Text>
                  <Text style={[styles.counter, { color: colors.textMuted }]}>
                    Optional
                  </Text>
                </View>

                <View
                  style={[
                    styles.emojiInputWrap,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        focusedField === "emoji" ? accentBg : colors.border,
                    },
                  ]}
                >
                  <TextInput
                    value={emoji}
                    onChangeText={setEmoji}
                    onFocus={() => setFocusedField("emoji")}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Pick below or type an emoji"
                    placeholderTextColor={colors.textMuted}
                    maxLength={10}
                    editable={!saving && !deleting}
                    style={[styles.emojiInput, { color: colors.text }]}
                  />

                  {emoji.length > 0 ? (
                    <Pressable
                      onPress={() => setEmoji("")}
                      hitSlop={10}
                      accessibilityLabel="Clear icon"
                      style={[
                        styles.clearCircle,
                        { backgroundColor: colors.borderStrong },
                      ]}
                    >
                      <X
                        size={12}
                        strokeWidth={2.5}
                        color={isDark ? "#0A0A0A" : "#FFFFFF"}
                      />
                    </Pressable>
                  ) : null}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.emojiRail}
                >
                  {QUICK_EMOJIS.map((item) => {
                    const selected = emoji.trim() === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => setEmoji(selected ? "" : item)}
                        disabled={saving || deleting}
                        style={[
                          styles.emojiChip,
                          {
                            backgroundColor: selected
                              ? accentBg
                              : colors.surface,
                            borderColor: selected ? accentBg : colors.border,
                          },
                        ]}
                      >
                        <Text style={styles.emojiChipText}>{item}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Description */}
              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Description
                  </Text>
                  <Text style={[styles.counter, { color: colors.textMuted }]}>
                    {description.length}/300
                  </Text>
                </View>

                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  onFocus={() => setFocusedField("description")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="What kind of places belong here?"
                  placeholderTextColor={colors.textMuted}
                  maxLength={300}
                  multiline
                  textAlignVertical="top"
                  editable={!saving && !deleting}
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "description"
                          ? accentBg
                          : colors.border,
                    },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Visibility Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              VISIBILITY
            </Text>

            <Pressable
              onPress={() => setIsPrivate((prev) => !prev)}
              disabled={saving || deleting}
              accessibilityRole="switch"
              accessibilityState={{ checked: isPrivate }}
              style={[
                styles.visibilityCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.visibilityIcon,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                {isPrivate ? (
                  <Lock size={18} strokeWidth={1.9} color={colors.icon} />
                ) : (
                  <Globe2 size={18} strokeWidth={1.9} color={colors.icon} />
                )}
              </View>

              <View style={styles.visibilityContent}>
                <Text style={[styles.visibilityTitle, { color: colors.text }]}>
                  {isPrivate ? "Private Collection" : "Public Collection"}
                </Text>
                <Text
                  style={[styles.visibilityDesc, { color: colors.textMuted }]}
                >
                  {isPrivate
                    ? "Only you can view this collection."
                    : "Anyone viewing your profile can see this collection."}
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
          </View>

          {/* Danger Zone */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.danger }]}>
              DANGER ZONE
            </Text>

            <View
              style={[
                styles.dangerCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? "rgba(239, 68, 68, 0.28)" : "#FECACA",
                },
              ]}
            >
              <Text
                style={[styles.dangerDesc, { color: colors.textSecondary }]}
              >
                Deleting this collection permanently removes the list and all
                saved place links inside it.
              </Text>

              <Pressable
                onPress={handleDelete}
                disabled={saving || deleting}
                style={({ pressed }) => [
                  styles.deleteButton,
                  {
                    backgroundColor: colors.dangerSubtle,
                    opacity: deleting ? 0.55 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color={colors.danger} />
                ) : (
                  <>
                    <Trash2 size={16} strokeWidth={2} color={colors.danger} />
                    <Text
                      style={[
                        styles.deleteButtonText,
                        { color: colors.danger },
                      ]}
                    >
                      Delete Collection
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>

        {/* Sticky Bottom Save Bar */}
        <View
          style={[
            styles.footerBar,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            style={({ pressed }) => [
              styles.saveButton,
              {
                backgroundColor: accentBg,
                opacity: !canSave ? 0.38 : pressed ? 0.85 : 1,
              },
            ]}
          >
            {saving ? (
              <View style={styles.btnInner}>
                <ActivityIndicator size="small" color={accentFg} />
                <Text style={[styles.saveButtonText, { color: accentFg }]}>
                  Saving...
                </Text>
              </View>
            ) : (
              <View style={styles.btnInner}>
                <Save size={17} strokeWidth={2.2} color={accentFg} />
                <Text style={[styles.saveButtonText, { color: accentFg }]}>
                  Save Changes
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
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
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  topSpacer: {
    width: 36,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 24,
  },
  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  previewIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  previewEmoji: {
    fontSize: 22,
  },
  previewName: {
    fontSize: 15.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  previewDesc: {
    marginTop: 2,
    fontSize: 12,
  },
  previewBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
    marginLeft: 2,
  },
  fields: {
    gap: 18,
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
    fontSize: 11.5,
    fontWeight: "500",
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  textArea: {
    minHeight: 110,
    paddingTop: 12,
    paddingBottom: 12,
  },
  emojiInputWrap: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  emojiInput: {
    flex: 1,
    height: "100%",
    fontSize: 15,
  },
  clearCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiRail: {
    paddingTop: 4,
    gap: 8,
  },
  emojiChip: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiChipText: {
    fontSize: 19,
  },
  visibilityCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  visibilityIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  visibilityContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },
  visibilityTitle: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  visibilityDesc: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
    justifyContent: "center",
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  dangerCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  dangerDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  deleteButton: {
    height: 46,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  footerBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  saveButton: {
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  btnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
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
  stateIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  stateTitle: {
    fontSize: 17.5,
    fontWeight: "700",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  stateSubtitle: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  stateActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 20,
  },
  primaryPill: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  primaryPillText: {
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryPill: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryPillText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
