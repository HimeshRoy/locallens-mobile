import { Check, X } from "lucide-react-native";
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
import { useState } from "react";
import { useCreateCollection } from "../../hooks/useCreateCollection";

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
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState("");

  const createCollection = useCreateCollection();

  const handleClose = () => {
    if (createCollection.isPending) {
      return;
    }

    setName("");
    setDescription("");
    setIsPrivate(false);
    setError("");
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
          setName("");
          setDescription("");
          setIsPrivate(false);
          setError("");
          onCreated();
        },
        onError: (error: any) => {
          const message = error?.response?.data?.message;

          setError(message || "Couldn't create the collection.");
        },
      },
    );
  };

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

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Create Collection</Text>

              <Text style={styles.subtitle}>
                Organize places you want to remember
              </Text>
            </View>

            <Pressable
              style={styles.closeButton}
              onPress={handleClose}
              disabled={createCollection.isPending}
            >
              <X size={20} strokeWidth={2} color="#18181b" />
            </Pressable>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Collection Name</Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Weekend Places"
                placeholderTextColor="#a1a1aa"
                maxLength={50}
                autoCapitalize="sentences"
                style={styles.input}
              />

              <Text style={styles.characterCount}>{name.length}/50</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>

              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="What is this collection about?"
                placeholderTextColor="#a1a1aa"
                multiline
                maxLength={200}
                textAlignVertical="top"
                style={[styles.input, styles.descriptionInput]}
              />

              <Text style={styles.characterCount}>
                {description.length}/200
              </Text>
            </View>

            <Pressable
              style={styles.visibilityRow}
              onPress={() => setIsPrivate((current) => !current)}
            >
              <View
                style={[styles.checkbox, isPrivate && styles.checkboxActive]}
              >
                {isPrivate ? (
                  <Check size={15} strokeWidth={2.5} color="#ffffff" />
                ) : null}
              </View>

              <View style={styles.visibilityContent}>
                <Text style={styles.visibilityTitle}>Private Collection</Text>

                <Text style={styles.visibilityText}>
                  Only you can see this collection
                </Text>
              </View>
            </Pressable>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={[
                styles.createButton,
                (!name.trim() || createCollection.isPending) &&
                  styles.createButtonDisabled,
              ]}
              onPress={handleCreate}
              disabled={!name.trim() || createCollection.isPending}
            >
              {createCollection.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.createButtonText}>Create Collection</Text>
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
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  sheet: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 30,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: "#ffffff",
  },

  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    marginBottom: 18,
    borderRadius: 4,
    backgroundColor: "#d4d4d8",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#71717a",
  },

  closeButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "#f4f4f5",
  },

  form: {
    marginTop: 22,
  },

  field: {
    marginBottom: 18,
  },

  label: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "600",
    color: "#18181b",
  },

  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    fontSize: 14,
    color: "#18181b",
    backgroundColor: "#ffffff",
  },

  descriptionInput: {
    minHeight: 90,
    paddingTop: 13,
  },

  characterCount: {
    marginTop: 5,
    textAlign: "right",
    fontSize: 11,
    color: "#a1a1aa",
  },

  visibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
  },

  checkbox: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#d4d4d8",
    borderRadius: 6,
  },

  checkboxActive: {
    borderColor: "#2563eb",
    backgroundColor: "#2563eb",
  },

  visibilityContent: {
    flex: 1,
    marginLeft: 11,
  },

  visibilityTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  visibilityText: {
    marginTop: 3,
    fontSize: 12,
    color: "#71717a",
  },

  error: {
    marginTop: 12,
    fontSize: 12,
    color: "#dc2626",
  },

  createButton: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    borderRadius: 13,
    backgroundColor: "#2563eb",
  },

  createButtonDisabled: {
    opacity: 0.5,
  },

  createButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },
});
