import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Globe2,
  Lock,
  Save,
  Trash2,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

import Navbar from "../../../components/Navbar";
import { useCollection } from "../../../hooks/useCollection";
import { useUpdateCollection } from "../../../hooks/useUpdateCollection";
import { useDeleteCollection } from "../../../hooks/useDeleteCollection";

export default function EditCollectionPage() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const collectionId = Array.isArray(id) ? id[0] : id;

  const { data, isLoading, isError } =
    useCollection(collectionId);

  const updateCollection = useUpdateCollection();
  const deleteCollection = useDeleteCollection();

  const collection = data?.data;

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    if (!collection) {
      return;
    }

    setName(collection.name ?? "");
    setEmoji(collection.emoji ?? "");
    setDescription(collection.description ?? "");
    setIsPrivate(Boolean(collection.isPrivate));
  }, [collection]);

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
          description:
            trimmedDescription || undefined,
          isPrivate,
        },
      },
      {
        onSuccess: () => {
          router.replace(
            `/collections/${collectionId}` as any,
          );
        },
        onError: (error: any) => {
          const message =
            error?.response?.data?.message ||
            "Unable to update collection. Please try again.";

          Alert.alert("Update failed", message);
        },
      },
    );
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Collection",
      "Are you sure you want to delete this collection? All places saved inside it will be removed from the collection.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteCollection.mutate(collectionId, {
              onSuccess: () => {
                router.replace(
                  "/(tabs)/profile" as any,
                );
              },
              onError: (error: any) => {
                const message =
                  error?.response?.data?.message ||
                  "Unable to delete collection. Please try again.";

                Alert.alert(
                  "Delete failed",
                  message,
                );
              },
            });
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <SafeAreaView
          style={styles.safeContent}
          edges={["bottom"]}
        >
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color="#2563eb"
            />

            <Text style={styles.loadingText}>
              Loading collection...
            </Text>
          </View>
        </SafeAreaView>
      </SafeAreaView>
    );
  }

  if (isError || !collection) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <SafeAreaView
          style={styles.safeContent}
          edges={["bottom"]}
        >
          <View style={styles.center}>
            <Text style={styles.errorTitle}>
              Unable to load collection
            </Text>

            <Text style={styles.errorText}>
              The collection could not be found or you do
              not have access to it.
            </Text>

            <Pressable
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Text style={styles.backButtonText}>
                Go Back
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </SafeAreaView>
    );
  }

  const saving = updateCollection.isPending;
  const deleting = deleteCollection.isPending;

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <SafeAreaView
        style={styles.safeContent}
        edges={["bottom"]}
      >
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : undefined
          }
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.topBar}>
              <View style={styles.titleContainer}>
                <Text style={styles.title}>
                  Edit Collection
                </Text>

                <Text style={styles.subtitle}>
                  Update your collection details
                </Text>
              </View>
            </View>

            <View style={styles.form}>
              <View style={styles.section}>
                <Text style={styles.label}>
                  Collection Name
                </Text>

                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter collection name"
                  placeholderTextColor="#a1a1aa"
                  maxLength={50}
                  style={styles.input}
                  autoCapitalize="sentences"
                />

                <Text style={styles.counter}>
                  {name.length}/50
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>
                  Collection Icon
                </Text>

                <TextInput
                  value={emoji}
                  onChangeText={setEmoji}
                  placeholder="Add an icon"
                  placeholderTextColor="#a1a1aa"
                  maxLength={10}
                  style={styles.input}
                />

                <Text style={styles.counter}>
                  {emoji.length}/10
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>
                  Description
                </Text>

                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add a description"
                  placeholderTextColor="#a1a1aa"
                  maxLength={300}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.input,
                    styles.textArea,
                  ]}
                />

                <Text style={styles.counter}>
                  {description.length}/300
                </Text>
              </View>

              <View style={styles.visibilityCard}>
                <View style={styles.visibilityIcon}>
                  {isPrivate ? (
                    <Lock
                      size={20}
                      strokeWidth={1.8}
                      color="#18181b"
                    />
                  ) : (
                    <Globe2
                      size={20}
                      strokeWidth={1.8}
                      color="#18181b"
                    />
                  )}
                </View>

                <View style={styles.visibilityContent}>
                  <Text style={styles.visibilityTitle}>
                    {isPrivate
                      ? "Private Collection"
                      : "Public Collection"}
                  </Text>

                  <Text
                    style={
                      styles.visibilityDescription
                    }
                  >
                    {isPrivate
                      ? "Only you can see this collection."
                      : "This collection can be visible to other users."}
                  </Text>
                </View>

                <Switch
                  value={isPrivate}
                  onValueChange={setIsPrivate}
                />
              </View>

              <Pressable
                style={[
                  styles.saveButton,
                  saving && styles.disabledButton,
                ]}
                onPress={handleSave}
                disabled={saving || deleting}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Save
                      size={19}
                      strokeWidth={2}
                      color="#ffffff"
                    />

                    <Text
                      style={styles.saveButtonText}
                    >
                      Save Changes
                    </Text>
                  </>
                )}
              </Pressable>

              <View style={styles.dangerSection}>
                <Text style={styles.dangerTitle}>
                  Danger Zone
                </Text>

                <Text
                  style={styles.dangerDescription}
                >
                  Deleting this collection permanently
                  removes the collection and its saved
                  places.
                </Text>

                <Pressable
                  style={[
                    styles.deleteButton,
                    deleting &&
                      styles.disabledDeleteButton,
                  ]}
                  onPress={handleDelete}
                  disabled={saving || deleting}
                >
                  {deleting ? (
                    <ActivityIndicator color="#dc2626" />
                  ) : (
                    <>
                      <Trash2
                        size={19}
                        strokeWidth={2}
                        color="#dc2626"
                      />

                      <Text
                        style={
                          styles.deleteButtonText
                        }
                      >
                        Delete Collection
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  safeContent: {
    flex: 1,
  },

  keyboard: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 50,
  },

  topBar: {
    alignItems: "center",
    marginBottom: 28,
  },

  titleContainer: {
    alignItems: "center",
  },

  title: {
    fontSize: 21,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#71717a",
  },

  form: {
    gap: 22,
  },

  section: {
    position: "relative",
  },

  label: {
    marginBottom: 9,
    fontSize: 14,
    fontWeight: "600",
    color: "#27272a",
  },

  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    paddingHorizontal: 15,
    fontSize: 15,
    color: "#18181b",
    backgroundColor: "#fafafa",
  },

  textArea: {
    minHeight: 120,
    paddingTop: 14,
    paddingBottom: 14,
  },

  counter: {
    alignSelf: "flex-end",
    marginTop: 6,
    fontSize: 11,
    color: "#a1a1aa",
  },

  visibilityCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    backgroundColor: "#fafafa",
  },

  visibilityIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 21,
    backgroundColor: "#ffffff",
  },

  visibilityContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 10,
  },

  visibilityTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  visibilityDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: "#71717a",
  },

  saveButton: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: 2,
    borderRadius: 15,
    backgroundColor: "#2563eb",
  },

  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },

  disabledButton: {
    opacity: 0.65,
  },

  dangerSection: {
    marginTop: 18,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
  },

  dangerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#dc2626",
  },

  dangerDescription: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    color: "#71717a",
  },

  deleteButton: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 14,
    backgroundColor: "#fef2f2",
  },

  disabledDeleteButton: {
    opacity: 0.6,
  },

  deleteButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#dc2626",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#71717a",
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    color: "#18181b",
  },

  errorText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: "#71717a",
  },

  backButton: {
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingHorizontal: 20,
    borderRadius: 13,
    backgroundColor: "#18181b",
  },

  backButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
});