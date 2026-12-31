import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Folder,
  Globe2,
  Lock,
  MapPin,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

import Navbar from "../../components/Navbar";
import { useCollection } from "../../hooks/useCollection";
import { useRemovePlaceFromCollection } from "../../hooks/useRemovePlaceFromCollection";
import { useDeleteCollection } from "../../hooks/useDeleteCollection";

export default function CollectionDetailsScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const collectionId = Array.isArray(id) ? id[0] : id;

  const { data, isLoading, isError } = useCollection(collectionId);

  const removePlace = useRemovePlaceFromCollection();
  const deleteCollection = useDeleteCollection();

  const [menuVisible, setMenuVisible] = useState(false);

  const collection = data?.data;
  const places = collection?.places ?? [];

  const closeMenu = () => {
    setMenuVisible(false);
  };

  const handlePlacePress = (slug: string) => {
    router.push(`/places/${slug}` as any);
  };

  const handleRemovePlace = (placeId: string, placeName: string) => {
    Alert.alert("Remove Place", `Remove "${placeName}" from this collection?`, [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          removePlace.mutate({
            collectionId,
            placeId,
          });
        },
      },
    ]);
  };

  const handleEditCollection = () => {
    closeMenu();

    router.push(`/collections/${collectionId}/edit` as any);
  };

  const handleDeleteCollection = () => {
    closeMenu();

    Alert.alert(
      "Delete Collection",
      `Delete "${collection?.name}"? This will remove the collection and all places saved inside it.`,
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
                router.replace("/(tabs)/profile" as any);
              },
              onError: (error: any) => {
                const message =
                  error?.response?.data?.message ||
                  "Unable to delete collection. Please try again.";

                Alert.alert("Delete failed", message);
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

        <SafeAreaView style={styles.safeContent} edges={["bottom"]}>
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2563eb" />

            <Text style={styles.loadingText}>Loading collection...</Text>
          </View>
        </SafeAreaView>
      </SafeAreaView>
    );
  }

  if (isError || !collection) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <SafeAreaView style={styles.safeContent} edges={["bottom"]}>
          <View style={styles.errorContainer}>
            <View style={styles.errorIcon}>
              <Folder size={30} strokeWidth={1.6} color="#71717a" />
            </View>

            <Text style={styles.errorTitle}>Collection not found</Text>

            <Text style={styles.errorText}>
              This collection may have been deleted or is no longer available.
            </Text>

            <Pressable style={styles.backButton} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <SafeAreaView style={styles.safeContent} edges={["bottom"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.topBar}>
            <Text style={styles.topBarTitle}>Collection</Text>

            <Pressable
              style={styles.menuButton}
              onPress={() => setMenuVisible(true)}
            >
              <MoreVertical size={22} strokeWidth={2} color="#18181b" />
            </Pressable>
          </View>

          <View style={styles.collectionHeader}>
            <View style={styles.folderIcon}>
              <Folder size={31} strokeWidth={1.8} color="#2563eb" />
            </View>

            <View style={styles.collectionDetails}>
              <Text style={styles.collectionName} numberOfLines={1}>
                {collection.name}
              </Text>

              {collection.description ? (
                <Text style={styles.description} numberOfLines={2}>
                  {collection.description}
                </Text>
              ) : null}

              <View style={styles.collectionMeta}>
                <View style={styles.metaItem}>
                  {collection.isPrivate ? (
                    <Lock size={15} strokeWidth={1.8} color="#71717a" />
                  ) : (
                    <Globe2 size={15} strokeWidth={1.8} color="#71717a" />
                  )}

                  <Text style={styles.metaText}>
                    {collection.isPrivate ? "Private" : "Public"}
                  </Text>
                </View>

                <View style={styles.metaDot} />

                <View style={styles.metaItem}>
                  <MapPin size={15} strokeWidth={1.8} color="#71717a" />

                  <Text style={styles.metaText}>
                    {places.length} {places.length === 1 ? "place" : "places"}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Places</Text>

            <Text style={styles.sectionCount}>{places.length}</Text>
          </View>

          {places.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Folder size={27} strokeWidth={1.6} color="#71717a" />
              </View>

              <Text style={styles.emptyTitle}>No places yet</Text>

              <Text style={styles.emptyText}>
                Places you save to this collection will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.placeGrid}>
              {places.map((item: any) => {
                const place = item.place;

                return (
                  <View key={item.id} style={styles.placeCard}>
                    <Pressable onPress={() => handlePlacePress(place.slug)}>
                      <View style={styles.placeImageContainer}>
                        {place.coverImage ? (
                          <Image
                            source={{
                              uri: place.coverImage,
                            }}
                            style={styles.placeImage}
                          />
                        ) : (
                          <View style={styles.imagePlaceholder}>
                            <MapPin
                              size={25}
                              strokeWidth={1.6}
                              color="#a1a1aa"
                            />
                          </View>
                        )}
                      </View>

                      <View style={styles.placeInfo}>
                        <Text style={styles.placeName} numberOfLines={1}>
                          {place.name}
                        </Text>

                        {place.city ? (
                          <Text style={styles.placeLocation} numberOfLines={1}>
                            {place.city}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>

                    <Pressable
                      style={styles.removeButton}
                      onPress={() => handleRemovePlace(place.id, place.name)}
                      disabled={removePlace.isPending}
                    >
                      {removePlace.isPending &&
                      removePlace.variables?.placeId === place.id ? (
                        <ActivityIndicator size="small" color="#dc2626" />
                      ) : (
                        <X size={17} strokeWidth={2} color="#52525b" />
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <View style={styles.modalContainer}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} />

          <View style={styles.menu}>
            <Pressable style={styles.menuItem} onPress={handleEditCollection}>
              <View style={styles.menuIcon}>
                <Pencil size={19} strokeWidth={1.9} color="#18181b" />
              </View>

              <Text style={styles.menuText}>Edit Collection</Text>
            </Pressable>

            <View style={styles.menuDivider} />

            <Pressable style={styles.menuItem} onPress={handleDeleteCollection}>
              <View style={styles.menuIcon}>
                <Trash2 size={19} strokeWidth={1.9} color="#dc2626" />
              </View>

              <Text style={styles.deleteMenuText}>Delete Collection</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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

  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  topBar: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  topBarTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  menuButton: {
    position: "absolute",
    right: 0,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  collectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 18,
    paddingBottom: 30,
  },

  folderIcon: {
    width: 74,
    height: 74,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    flexShrink: 0,
  },

  collectionDetails: {
    flex: 1,
    marginLeft: 17,
    minWidth: 0,
  },

  collectionName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#18181b",
  },

  description: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18,
    color: "#71717a",
  },

  collectionMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 11,
  },

  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  metaText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#71717a",
  },

  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    marginHorizontal: 9,
    backgroundColor: "#a1a1aa",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#18181b",
  },

  sectionCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#71717a",
  },

  placeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 18,
  },

  placeCard: {
    width: "48.2%",
    position: "relative",
  },

  placeImageContainer: {
    width: "100%",
    aspectRatio: 1,
    overflow: "hidden",
    borderRadius: 14,
    backgroundColor: "#f4f4f5",
  },

  placeImage: {
    width: "100%",
    height: "100%",
  },

  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  placeInfo: {
    paddingTop: 8,
    paddingHorizontal: 2,
  },

  placeName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  placeLocation: {
    marginTop: 3,
    fontSize: 11,
    color: "#71717a",
  },

  removeButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.95)",
  },

  modalContainer: {
    flex: 1,
    alignItems: "flex-end",
  },

  menu: {
    width: 210,
    marginTop: 150,
    marginRight: 16,
    borderRadius: 16,
    paddingVertical: 5,
    backgroundColor: "#ffffff",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 10,
  },

  menuItem: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
  },

  menuIcon: {
    width: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  menuText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  deleteMenuText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#dc2626",
  },

  menuDivider: {
    height: 1,
    marginHorizontal: 12,
    backgroundColor: "#f4f4f5",
  },

  emptyState: {
    alignItems: "center",
    paddingVertical: 55,
    paddingHorizontal: 30,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  emptyTitle: {
    marginTop: 13,
    fontSize: 16,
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

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#71717a",
  },

  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
  },

  errorTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  errorText: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    color: "#71717a",
  },

  backButton: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },

  backButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },
});
