import { ImagePlus, Trash2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Image,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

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
  maxPhotos?: number;
}

export default function EditablePhotoCarousel({
  photos,
  onAdd,
  onRemoveNew,
  canAdd,
  maxPhotos = 10,
}: EditablePhotoCarouselProps) {
  const { colors, isDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();

  const [containerWidth, setContainerWidth] = useState(windowWidth - 32);
  const [activeIndex, setActiveIndex] = useState(0);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    if (activeIndex >= photos.length) {
      setActiveIndex(Math.max(0, photos.length - 1));
    }
  }, [photos.length, activeIndex]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.width;
    if (measured > 0 && Math.abs(measured - containerWidth) > 1) {
      setContainerWidth(measured);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (containerWidth <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / containerWidth);
    if (next !== activeIndex && next >= 0 && next < photos.length) {
      setActiveIndex(next);
    }
  };

  const safeIndex = Math.min(activeIndex, Math.max(photos.length - 1, 0));
  const currentPhoto = photos[safeIndex];
  const mediaHeight = Math.round(containerWidth * 0.66);

  return (
    <View onLayout={handleLayout}>
      {photos.length > 0 ? (
        <View
          style={[
            styles.carousel,
            {
              height: mediaHeight,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            scrollEventThrottle={16}
            onScroll={handleScroll}
          >
            {photos.map((photo) => (
              <Image
                key={photo.id}
                source={{ uri: photo.uri }}
                style={{
                  width: containerWidth,
                  height: mediaHeight,
                  resizeMode: "cover",
                }}
              />
            ))}
          </ScrollView>

          {/* Top Controls */}
          <View pointerEvents="box-none" style={styles.topControls}>
            <View style={styles.counterPill}>
              <Text style={styles.counterText}>
                {safeIndex + 1} / {photos.length}
              </Text>
            </View>

            {currentPhoto?.isNew ? (
              <Pressable
                onPress={() => onRemoveNew(currentPhoto.id)}
                hitSlop={8}
                accessibilityLabel="Remove photo"
                style={({ pressed }) => [
                  styles.removeBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Trash2 size={15} strokeWidth={2.1} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </View>

          {currentPhoto?.isNew ? (
            <View
              pointerEvents="none"
              style={[styles.newBadge, { backgroundColor: accentBg }]}
            >
              <Text style={[styles.newBadgeText, { color: accentFg }]}>
                New
              </Text>
            </View>
          ) : null}

          {photos.length > 1 ? (
            <View pointerEvents="none" style={styles.dotsRow}>
              {photos.map((photo, index) => (
                <View
                  key={photo.id}
                  style={[styles.dot, index === safeIndex && styles.activeDot]}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <Pressable
          onPress={onAdd}
          disabled={!canAdd}
          style={({ pressed }) => [
            styles.emptyBox,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <View
            style={[
              styles.emptyIcon,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <ImagePlus size={24} strokeWidth={1.8} color={accentBg} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Add photos
          </Text>
          <Text style={[styles.emptySub, { color: colors.textMuted }]}>
            Tap to pick up to {maxPhotos} photos (max 5 MB each)
          </Text>
        </Pressable>
      )}

      {/* Footer Info + Add Button */}
      <View style={styles.footerRow}>
        <View style={styles.footerInfo}>
          <Text style={[styles.countText, { color: colors.text }]}>
            {photos.length} / {maxPhotos} photos
          </Text>
          <Text style={[styles.hintText, { color: colors.textMuted }]}>
            JPG, PNG or WEBP · Max 5 MB per image
          </Text>
        </View>

        <Pressable
          onPress={onAdd}
          disabled={!canAdd}
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: accentBg,
              opacity: !canAdd ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <ImagePlus size={16} strokeWidth={2.1} color={accentFg} />
          <Text style={[styles.addBtnText, { color: accentFg }]}>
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
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    position: "relative",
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
  counterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.68)",
  },
  counterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(220, 38, 38, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.75,
  },
  newBadge: {
    position: "absolute",
    left: 12,
    bottom: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  newBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  dotsRow: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  activeDot: {
    width: 16,
    backgroundColor: "#FFFFFF",
  },
  emptyBox: {
    width: "100%",
    height: 210,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptySub: {
    marginTop: 4,
    fontSize: 12,
    textAlign: "center",
  },
  footerRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  footerInfo: {
    flex: 1,
  },
  countText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  hintText: {
    marginTop: 2,
    fontSize: 11,
  },
  addBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
});
