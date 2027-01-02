import { useQueries, useQueryClient } from "@tanstack/react-query";
import { Check, Folder, FolderPlus, Plus, X } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { collectionApi } from "@/api/collection.api";
import { useAppTheme } from "@/hooks/use-theme";
import { useMyCollections } from "@/hooks/useMyCollections";
import CreateCollectionModal from "./CreateCollectionModal";

const BRAND_BLUE = "#1D4ED8";

interface CollectionPickerModalProps {
  visible: boolean;
  placeId: string;
  onClose: () => void;
}

export default function CollectionPickerModal({
  visible,
  placeId,
  onClose,
}: CollectionPickerModalProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useMyCollections();
  const [showCreate, setShowCreate] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const collections = data?.data ?? [];

  const collectionDetails = useQueries({
    queries: collections.map((collection: any) => ({
      queryKey: ["collection", collection.id],
      queryFn: () => collectionApi.getById(collection.id),
      enabled: visible,
    })),
  }) as Array<{
    data?: any;
    isLoading: boolean;
  }>;

  const handleToggle = async (
    collectionId: string,
    isInCollection: boolean,
  ) => {
    if (togglingId) return;

    try {
      setTogglingId(collectionId);

      if (isInCollection) {
        await collectionApi.removePlace(collectionId, placeId);
      } else {
        await collectionApi.addPlace(collectionId, placeId);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-collections"] }),
        queryClient.invalidateQueries({ queryKey: ["collections"] }),
        queryClient.invalidateQueries({
          queryKey: ["collection", collectionId],
        }),
      ]);
    } catch (error: any) {
      console.log("Collection Error:", error.response?.data ?? error.message);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <>
      <Modal
        visible={visible && !showCreate}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.container}>
          <Pressable style={styles.backdrop} onPress={onClose} />

          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong },
              ]}
            />

            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={[styles.title, { color: colors.text }]}>
                  Save to Collection
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  Choose one or more collections
                </Text>
              </View>

              <Pressable
                onPress={onClose}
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

            <Pressable
              onPress={() => setShowCreate(true)}
              style={({ pressed }) => [
                styles.createRow,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[styles.createIcon, { backgroundColor: accentBg }]}
              >
                <Plus size={18} strokeWidth={2.4} color={accentFg} />
              </View>

              <View style={styles.createBody}>
                <Text style={[styles.createTitle, { color: colors.text }]}>
                  New Collection
                </Text>
                <Text
                  style={[styles.createSubtitle, { color: colors.textMuted }]}
                >
                  Create a list to organize your places
                </Text>
              </View>
            </Pressable>

            <View
              style={[styles.divider, { backgroundColor: colors.border }]}
            />

            {isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color={accentBg} />
                <Text style={[styles.stateText, { color: colors.textMuted }]}>
                  Loading collections...
                </Text>
              </View>
            ) : isError ? (
              <View style={styles.center}>
                <Text style={[styles.stateText, { color: colors.textMuted }]}>
                  Couldn&apos;t load your collections.
                </Text>
              </View>
            ) : collections.length === 0 ? (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyIcon,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <FolderPlus
                    size={22}
                    strokeWidth={1.7}
                    color={colors.iconMuted}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  No collections yet
                </Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Create your first collection above to start saving places.
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
              >
                {collections.map((collection: any, index: number) => {
                  const detail =
                    collectionDetails[index]?.data?.data ??
                    collectionDetails[index]?.data ??
                    null;

                  const isInCollection =
                    detail?.places?.some(
                      (item: any) => item.place?.id === placeId,
                    ) ?? false;

                  const isChecking = collectionDetails[index]?.isLoading;
                  const isUpdating = togglingId === collection.id;
                  const count = collection.placesCount ?? 0;

                  return (
                    <Pressable
                      key={collection.id}
                      onPress={() =>
                        handleToggle(collection.id, isInCollection)
                      }
                      disabled={Boolean(togglingId) || isChecking}
                      style={({ pressed }) => [
                        styles.collectionRow,
                        {
                          backgroundColor: pressed
                            ? colors.surface
                            : "transparent",
                        },
                      ]}
                    >
                      {collection.coverImage ? (
                        <Image
                          source={{ uri: collection.coverImage }}
                          style={[
                            styles.thumb,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                          ]}
                        />
                      ) : (
                        <View
                          style={[
                            styles.thumbFallback,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Folder
                            size={19}
                            strokeWidth={1.8}
                            color={colors.iconMuted}
                          />
                        </View>
                      )}

                      <View style={styles.collectionInfo}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.collectionName,
                            { color: colors.text },
                          ]}
                        >
                          {collection.emoji ? `${collection.emoji} ` : ""}
                          {collection.name}
                        </Text>
                        <Text
                          style={[
                            styles.collectionCount,
                            { color: colors.textMuted },
                          ]}
                        >
                          {count} {count === 1 ? "place" : "places"}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.checkCircle,
                          isInCollection
                            ? {
                                backgroundColor: accentBg,
                                borderColor: accentBg,
                              }
                            : {
                                backgroundColor: "transparent",
                                borderColor: colors.borderStrong,
                              },
                        ]}
                      >
                        {isUpdating || isChecking ? (
                          <ActivityIndicator
                            size="small"
                            color={isInCollection ? accentFg : accentBg}
                          />
                        ) : isInCollection ? (
                          <Check
                            size={15}
                            strokeWidth={2.6}
                            color={accentFg}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <CreateCollectionModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          queryClient.invalidateQueries({ queryKey: ["my-collections"] });
          queryClient.invalidateQueries({ queryKey: ["collections"] });
        }}
      />
    </>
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
    maxHeight: "80%",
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
  createRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  createIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  createBody: {
    flex: 1,
  },
  createTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  createSubtitle: {
    marginTop: 2,
    fontSize: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  listContent: {
    paddingBottom: 10,
    gap: 4,
  },
  collectionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 14,
    gap: 12,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumbFallback: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  collectionInfo: {
    flex: 1,
    minWidth: 0,
  },
  collectionName: {
    fontSize: 15,
    fontWeight: "600",
  },
  collectionCount: {
    marginTop: 2,
    fontSize: 12,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 36,
    gap: 10,
  },
  stateText: {
    fontSize: 13,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: "700",
  },
  emptyText: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: "center",
  },
});
