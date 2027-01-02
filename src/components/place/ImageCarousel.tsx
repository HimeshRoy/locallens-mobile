import { Image as PhotoIcon, ImageOff } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const ACTIVE_BAR_WIDTH = 24;
const DEFAULT_INTERVAL = 4000;

interface ImageCarouselProps {
  images: string[];
  height?: number;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  bottomInset?: number;
}

export default function ImageCarousel({
  images,
  height,
  autoPlay = true,
  autoPlayInterval = DEFAULT_INTERVAL,
  bottomInset = 38,
}: ImageCarouselProps) {
  const { width } = useWindowDimensions();
  const { colors } = useAppTheme();

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const heroHeight = height ?? Math.min(Math.round(width * 0.9), 420);
  const count = images.length;

  // Reset carousel if the place/images list changes
  useEffect(() => {
    setActiveIndex(0);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [count]);

  // Cleanup any pending resume timer on unmount
  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  // Frame-locked animated progress bar + repeating auto-advance
  useEffect(() => {
    progressAnim.stopAnimation();
    progressAnim.setValue(0);

    if (!autoPlay || paused || count <= 1 || width <= 0) {
      return;
    }

    const animation = Animated.timing(progressAnim, {
      toValue: 1,
      duration: autoPlayInterval,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    animation.start(({ finished }) => {
      if (!finished) return;

      const nextIndex = (activeIndex + 1) % count;
      scrollRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });
      setActiveIndex(nextIndex);
    });

    return () => {
      animation.stop();
    };
  }, [
    activeIndex,
    paused,
    count,
    width,
    autoPlay,
    autoPlayInterval,
    progressAnim,
  ]);

  const clearResumeTimer = () => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  };

  const handleScrollBeginDrag = () => {
    clearResumeTimer();
    setPaused(true);
  };

  const handleScrollEndDrag = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const velocityX = event.nativeEvent.velocity?.x ?? 0;
    // If user dragged slowly without momentum, sync index and resume
    if (Math.abs(velocityX) < 0.15) {
      const settled = Math.round(event.nativeEvent.contentOffset.x / width);
      if (settled >= 0 && settled < count) {
        setActiveIndex(settled);
      }
      clearResumeTimer();
      resumeTimerRef.current = setTimeout(() => setPaused(false), 350);
    }
  };

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    clearResumeTimer();
    const settled = Math.round(event.nativeEvent.contentOffset.x / width);
    if (settled >= 0 && settled < count) {
      setActiveIndex(settled);
    }
    setPaused(false);
  };

  const jumpToIndex = (index: number) => {
    if (index < 0 || index >= count) return;
    clearResumeTimer();
    setPaused(false);
    scrollRef.current?.scrollTo({
      x: index * width,
      animated: true,
    });
    setActiveIndex(index);
  };

  const progressTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-ACTIVE_BAR_WIDTH, 0],
    extrapolate: "clamp",
  });

  if (!count) {
    return (
      <View
        style={[
          styles.emptyWrap,
          {
            width,
            height: heroHeight,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <ImageOff size={26} strokeWidth={1.6} color={colors.iconMuted} />
        </View>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          No photos added yet
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height: heroHeight,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      >
        {images.map((uri, index) => (
          <Image
            key={`${uri}-${index}`}
            source={{ uri }}
            style={{ width, height: heroHeight, resizeMode: "cover" }}
          />
        ))}
      </ScrollView>

      {/* Soft Feathered Top Vignette (keeps status bar & Back/Share crisp) */}
      <View pointerEvents="none" style={styles.topScrim}>
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.34)" }]}
        />
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.20)" }]}
        />
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.09)" }]}
        />
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.03)" }]}
        />
      </View>

      {/* Soft Feathered Bottom Vignette (no harsh edge) */}
      <View pointerEvents="none" style={styles.bottomScrim}>
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.03)" }]}
        />
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.10)" }]}
        />
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.22)" }]}
        />
        <View
          style={[styles.scrimBand, { backgroundColor: "rgba(0,0,0,0.38)" }]}
        />
      </View>

      {/* Controls Overlay: Progress Dock + Glass Counter */}
      {count > 1 ? (
        <View
          pointerEvents="box-none"
          style={[styles.overlayRow, { bottom: bottomInset }]}
        >
          <View style={styles.overlaySpacer} />

          {/* Frosted Progress Pill */}
          <View style={styles.progressDock}>
            {images.map((_, index) => {
              const isActive = index === activeIndex;
              return (
                <Pressable
                  key={index}
                  onPress={() => jumpToIndex(index)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Photo ${index + 1} of ${count}`}
                >
                  {isActive ? (
                    <View style={styles.activeTrack}>
                      <Animated.View
                        style={[
                          styles.activeFill,
                          { transform: [{ translateX: progressTranslateX }] },
                        ]}
                      />
                    </View>
                  ) : (
                    <View style={styles.inactiveDot} />
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Counter Pill */}
          <View style={styles.counterWrap}>
            <View pointerEvents="none" style={styles.counterPill}>
              <PhotoIcon size={11} strokeWidth={2.2} color="#FFFFFF" />
              <Text allowFontScaling={false} style={styles.counterText}>
                {activeIndex + 1}/{count}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingBottom: 24,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "500",
  },
  topScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 96,
  },
  bottomScrim: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 112,
  },
  scrimBand: {
    flex: 1,
  },
  overlayRow: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  overlaySpacer: {
    flex: 1,
  },
  progressDock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.46)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  activeTrack: {
    width: ACTIVE_BAR_WIDTH,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.32)",
    overflow: "hidden",
  },
  activeFill: {
    width: ACTIVE_BAR_WIDTH,
    height: "100%",
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
  inactiveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.52)",
  },
  counterWrap: {
    flex: 1,
    alignItems: "flex-end",
  },
  counterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(10, 10, 10, 0.5)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  counterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.3,
    fontVariant: ["tabular-nums"],
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
});
