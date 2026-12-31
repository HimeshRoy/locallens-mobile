import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  X,
} from "lucide-react-native";

import {
  Dimensions,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useState } from "react";

const SCREEN_WIDTH =
  Dimensions.get("window").width;

const IMAGE_WIDTH =
  SCREEN_WIDTH - 72;

export interface EditablePhoto {
  id: string;
  uri: string;
  isNew?: boolean;
}

interface EditablePhotoCarouselProps {
  photos: EditablePhoto[];
  onAdd: () => void;
  onRemoveNew: (id: string) => void;
  canAdd: boolean;
}

export default function EditablePhotoCarousel({
  photos,
  onAdd,
  onRemoveNew,
  canAdd,
}: EditablePhotoCarouselProps) {
  const [index, setIndex] =
    useState(0);

  const hasPhotos =
    photos.length > 0;

  const safeIndex =
    Math.min(
      index,
      Math.max(photos.length - 1, 0),
    );

  const currentPhoto =
    photos[safeIndex];

  const previous = () => {
    if (!photos.length) {
      return;
    }

    setIndex((current) =>
      current <= 0
        ? photos.length - 1
        : current - 1,
    );
  };

  const next = () => {
    if (!photos.length) {
      return;
    }

    setIndex((current) =>
      current >= photos.length - 1
        ? 0
        : current + 1,
    );
  };

  return (
    <View>
      {hasPhotos ? (
        <View
          style={
            styles.carousel
          }
        >
          <Image
            source={{
              uri: currentPhoto.uri,
            }}
            style={styles.image}
            resizeMode="cover"
          />

          <View
            style={
              styles.topControls
            }
          >
            <View
              style={
                styles.counterBadge
              }
            >
              <Text
                style={
                  styles.counterText
                }
              >
                {safeIndex + 1} /{" "}
                {photos.length}
              </Text>
            </View>

            {currentPhoto.isNew && (
              <Pressable
                style={
                  styles.removeButton
                }
                onPress={() =>
                  onRemoveNew(
                    currentPhoto.id,
                  )
                }
              >
                <X
                  size={18}
                  color="#ffffff"
                  strokeWidth={2.5}
                />
              </Pressable>
            )}
          </View>

          {photos.length > 1 && (
            <>
              <Pressable
                style={[
                  styles.arrow,
                  styles.leftArrow,
                ]}
                onPress={previous}
              >
                <ChevronLeft
                  size={23}
                  color="#18181b"
                />
              </Pressable>

              <Pressable
                style={[
                  styles.arrow,
                  styles.rightArrow,
                ]}
                onPress={next}
              >
                <ChevronRight
                  size={23}
                  color="#18181b"
                />
              </Pressable>
            </>
          )}

          <View
            style={
              styles.dotsContainer
            }
          >
            {photos.map(
              (photo, photoIndex) => (
                <View
                  key={photo.id}
                  style={[
                    styles.dot,
                    photoIndex ===
                      safeIndex &&
                      styles.activeDot,
                  ]}
                />
              ),
            )}
          </View>
        </View>
      ) : (
        <View
          style={
            styles.emptyCarousel
          }
        >
          <ImagePlus
            size={36}
            color="#a1a1aa"
            strokeWidth={1.5}
          />

          <Text
            style={
              styles.emptyTitle
            }
          >
            No photos yet
          </Text>

          <Text
            style={
              styles.emptyDescription
            }
          >
            Add photos to showcase
            this place.
          </Text>
        </View>
      )}

      <View
        style={
          styles.photoInfoRow
        }
      >
        <View>
          <Text
            style={
              styles.photoCount
            }
          >
            {photos.length} / 10 photos
          </Text>

          <Text
            style={
              styles.photoHint
            }
          >
            Maximum 10 photos •
            5 MB per image
          </Text>
        </View>

        <Pressable
          disabled={!canAdd}
          style={[
            styles.addButton,
            !canAdd &&
              styles.disabledAddButton,
          ]}
          onPress={onAdd}
        >
          <ImagePlus
            size={17}
            color="#ffffff"
          />

          <Text
            style={
              styles.addButtonText
            }
          >
            Add Photos
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carousel: {
    width: "100%",
    height: 330,
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: "#f4f4f5",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  topControls: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  counterBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor:
      "rgba(0,0,0,0.65)",
  },

  counterText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#ffffff",
  },

  removeButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 99,
    backgroundColor:
      "rgba(220,38,38,0.9)",
  },

  arrow: {
    position: "absolute",
    top: "45%",
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 99,
    backgroundColor:
      "rgba(255,255,255,0.92)",
  },

  leftArrow: {
    left: 12,
  },

  rightArrow: {
    right: 12,
  },

  dotsContainer: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: 99,
    backgroundColor:
      "rgba(255,255,255,0.6)",
  },

  activeDot: {
    width: 18,
    backgroundColor:
      "#ffffff",
  },

  emptyCarousel: {
    width: "100%",
    height: 260,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#d4d4d8",
    borderRadius: 20,
    backgroundColor: "#fafafa",
  },

  emptyTitle: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: "700",
    color: "#3f3f46",
  },

  emptyDescription: {
    marginTop: 5,
    fontSize: 12,
    color: "#71717a",
  },

  photoInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 15,
  },

  photoCount: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
  },

  photoHint: {
    marginTop: 3,
    fontSize: 10,
    color: "#71717a",
  },

  addButton: {
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: "#2563eb",
  },

  addButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  disabledAddButton: {
    opacity: 0.4,
  },
});