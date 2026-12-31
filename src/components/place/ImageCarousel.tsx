import { ChevronLeft, ChevronRight } from "lucide-react-native";
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRef, useState } from "react";

interface ImageCarouselProps {
  images: string[];
}

const { width } = Dimensions.get("window");

export default function ImageCarousel({ images }: ImageCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const imageList =
    images.length > 0
      ? images
      : ["https://placehold.co/1200x700/e4e4e7/71717a?text=No+Image"];

  const nextImage = () => {
    const next = activeIndex === imageList.length - 1 ? 0 : activeIndex + 1;

    setActiveIndex(next);

    scrollRef.current?.scrollTo({
      x: next * width,
      animated: true,
    });
  };

  const previousImage = () => {
    const previous = activeIndex === 0 ? imageList.length - 1 : activeIndex - 1;

    setActiveIndex(previous);

    scrollRef.current?.scrollTo({
      x: previous * width,
      animated: true,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        decelerationRate="fast"
        onMomentumScrollEnd={(event) => {
          const index = Math.round(event.nativeEvent.contentOffset.x / width);

          setActiveIndex(index);
        }}
      >
        {imageList.map((image, index) => (
          <Image key={index} source={{ uri: image }} style={styles.image} />
        ))}
      </ScrollView>

      {imageList.length > 1 && (
        <>
          <Pressable
            onPress={previousImage}
            style={[styles.arrow, styles.leftArrow]}
          >
            <ChevronLeft size={22} color="#ffffff" strokeWidth={2} />
          </Pressable>

          <Pressable
            onPress={nextImage}
            style={[styles.arrow, styles.rightArrow]}
          >
            <ChevronRight size={22} color="#ffffff" strokeWidth={2} />
          </Pressable>

          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {activeIndex + 1} / {imageList.length}
            </Text>
          </View>
        </>
      )}

      {imageList.length > 1 && (
        <View style={styles.dots}>
          {imageList.map((_, index) => (
            <View
              key={index}
              style={[styles.dot, index === activeIndex && styles.activeDot]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: width * 0.62,
    overflow: "hidden",
    backgroundColor: "#f4f4f5",
  },

  image: {
    width,
    height: "100%",
  },

  arrow: {
    position: "absolute",
    top: "50%",
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -19,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  leftArrow: {
    left: 12,
  },

  rightArrow: {
    right: 12,
  },

  counter: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.55)",
  },

  counterText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#ffffff",
  },

  dots: {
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
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.55)",
  },

  activeDot: {
    width: 16,
    backgroundColor: "#ffffff",
  },
});
