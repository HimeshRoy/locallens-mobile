import { Bookmark, Check, FolderPlus, X } from "lucide-react-native";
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
import { useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";

import { useMyCollections } from "../../hooks/useMyCollections";
import { collectionApi } from "../../api/collection.api";
import { useAddPlaceToCollection } from "../../hooks/useAddPlaceToCollection";
import CreateCollectionModal from "./CreateCollectionModal";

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
  const { data, isLoading, isError } = useMyCollections();

  const [showCreate, setShowCreate] = useState(false);

  const addPlace = useAddPlaceToCollection();
  const queryClient = useQueryClient();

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

  const handleSelect = async (
    collectionId: string,
    isInCollection: boolean,
  ) => {
    if (addPlace.isPending) return;

    try {
      if (isInCollection) {
        await collectionApi.removePlace(collectionId, placeId);
      } else {
        await collectionApi.addPlace(collectionId, placeId);
      }

      await queryClient.invalidateQueries({
        queryKey: ["collections"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["collection", collectionId],
      });
    } catch (error: any) {
      console.log("Collection Error:", error.response?.data ?? error.message);
    }
  };

  const handleCreateNew = () => {
    setShowCreate(true);
  };

  const handleCollectionCreated = () => {
    setShowCreate(false);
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

          <View style={styles.sheet}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Save to Collection</Text>

                <Text style={styles.subtitle}>
                  Choose where to save this place
                </Text>
              </View>

              <Pressable style={styles.closeButton} onPress={onClose}>
                <X size={20} strokeWidth={2} color="#18181b" />
              </Pressable>
            </View>

            <Pressable style={styles.createButton} onPress={handleCreateNew}>
              <View style={styles.createIcon}>
                <FolderPlus size={20} strokeWidth={1.9} color="#2563eb" />
              </View>

              <View style={styles.createContent}>
                <Text style={styles.createTitle}>Create New Collection</Text>

                <Text style={styles.createSubtitle}>
                  Organize your favorite places
                </Text>
              </View>
            </Pressable>

            <View style={styles.divider} />

            {isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color="#2563eb" />

                <Text style={styles.loadingText}>Loading collections...</Text>
              </View>
            ) : isError ? (
              <View style={styles.center}>
                <Text style={styles.errorText}>
                  Couldn't load your collections.
                </Text>
              </View>
            ) : collections.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <FolderPlus size={25} strokeWidth={1.7} color="#71717a" />
                </View>

                <Text style={styles.emptyTitle}>No collections yet</Text>

                <Text style={styles.emptyText}>
                  Create your first collection to start saving places.
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.collectionList}
              >
                {collections.map((collection: any, index: number) => {
                  const collectionData =
                    collectionDetails[index]?.data?.data ??
                    collectionDetails[index]?.data ??
                    null;

                  const isInCollection =
                    collectionData?.places?.some(
                      (item: any) => item.place?.id === placeId,
                    ) ?? false;

                  const isLoadingCollection =
                    collectionDetails[index]?.isLoading;

                  const isChanging =
                    addPlace.isPending &&
                    addPlace.variables?.collectionId === collection.id;

                  return (
                    <Pressable
                      key={collection.id}
                      style={styles.collectionItem}
                      onPress={() =>
                        handleSelect(collection.id, isInCollection)
                      }
                      disabled={addPlace.isPending || isLoadingCollection}
                    >
                      <View
                        style={[
                          styles.selectButton,
                          isInCollection && styles.selectButtonActive,
                        ]}
                      >
                        {isChanging || isLoadingCollection ? (
                          <ActivityIndicator
                            size="small"
                            color={isInCollection ? "#18181b" : "#2563eb"}
                          />
                        ) : (
                          <Bookmark
                            size={21}
                            strokeWidth={1.8}
                            color={isInCollection ? "#18181b" : "#a1a1aa"}
                            fill={isInCollection ? "#18181b" : "transparent"}
                          />
                        )}
                      </View>

                      <View style={styles.collectionInfo}>
                        <Text style={styles.collectionName} numberOfLines={1}>
                          {collection.name}
                        </Text>

                        <Text style={styles.collectionCount}>
                          {collection.placesCount ?? 0}{" "}
                          {collection.placesCount === 1 ? "place" : "places"}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.selectButton,
                          isInCollection && styles.selectButtonActive,
                        ]}
                      >
                        {isChanging || isLoadingCollection ? (
                          <ActivityIndicator
                            size="small"
                            color={isInCollection ? "#18181b" : "#2563eb"}
                          />
                        ) : (
                          <Check
                            size={21}
                            color={isInCollection ? "#ccbf02" : "#a1a1aa"}
                          />
                        )}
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
        onCreated={handleCollectionCreated}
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
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  sheet: {
    maxHeight: "78%",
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

  createButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: "#dbeafe",
    borderRadius: 14,
    backgroundColor: "#eff6ff",
  },

  createIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#ffffff",
  },

  createContent: {
    flex: 1,
    marginLeft: 12,
  },

  createTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  createSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#71717a",
  },

  divider: {
    height: 1,
    marginVertical: 17,
    backgroundColor: "#e4e4e7",
  },

  collectionList: {
    paddingBottom: 10,
  },

  collectionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },

  collectionCover: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 11,
    backgroundColor: "#f4f4f5",
  },

  coverImage: {
    width: "100%",
    height: "100%",
  },

  collectionInfo: {
    flex: 1,
    marginLeft: 12,
  },

  collectionName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#18181b",
  },

  collectionCount: {
    marginTop: 4,
    fontSize: 12,
    color: "#71717a",
  },

  selectButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },

  selectButtonActive: {
    borderRadius: 19,
    backgroundColor: "#f4f4f5",
  },

  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 35,
  },

  loadingText: {
    marginTop: 9,
    fontSize: 12,
    color: "#71717a",
  },

  errorText: {
    fontSize: 13,
    color: "#71717a",
  },

  emptyState: {
    alignItems: "center",
    paddingVertical: 25,
    paddingHorizontal: 30,
  },

  emptyIcon: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    backgroundColor: "#f4f4f5",
  },

  emptyTitle: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: "700",
    color: "#18181b",
  },

  emptyText: {
    marginTop: 5,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    color: "#71717a",
  },
});
