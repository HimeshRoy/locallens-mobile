import { useRouter } from "expo-router";
import {
  Compass,
  MapPinOff,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { categoriesApi } from "@/api/categories.api";
import { feedApi } from "@/api/feed.api";
import FeedCard from "@/components/FeedCard";
import { useAppTheme } from "@/hooks/use-theme";
import { getCurrentLocation } from "@/services/location";

const BRAND_BLUE = "#1D4ED8";
const PAGE_LIMIT = 10;

type SortMode = "recommended" | "nearest" | "top_rated";

interface CategoryItem {
  id: string;
  name: string;
  slug?: string;
}

const SORT_OPTIONS: { key: SortMode; label: string }[] = [
  { key: "recommended", label: "For You" },
  { key: "nearest", label: "Nearest" },
  { key: "top_rated", label: "Top Rated" },
];

function FeedSkeleton() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        styles.skeletonCard,
        { borderBottomColor: colors.border, opacity: pulse },
      ]}
    >
      <View style={styles.skeletonHeader}>
        <View
          style={[styles.skeletonAvatar, { backgroundColor: colors.surface }]}
        />
        <View style={styles.skeletonHeaderLines}>
          <View
            style={[styles.skeletonName, { backgroundColor: colors.surface }]}
          />
          <View
            style={[
              styles.skeletonSubline,
              { backgroundColor: colors.surface },
            ]}
          />
        </View>
      </View>

      <View
        style={{
          width,
          height: Math.round(width * 0.9),
          backgroundColor: colors.surface,
        }}
      />

      <View style={styles.skeletonBody}>
        <View
          style={[styles.skeletonTitle, { backgroundColor: colors.surface }]}
        />
        <View
          style={[styles.skeletonLine, { backgroundColor: colors.surface }]}
        />
        <View
          style={[
            styles.skeletonLineShort,
            { backgroundColor: colors.surface },
          ]}
        />
      </View>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const [places, setPlaces] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortMode, setSortMode] = useState<SortMode>("recommended");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [locationUnavailable, setLocationUnavailable] = useState(false);

  const pageRef = useRef(1);
  const coordsRef = useRef<{ latitude?: number; longitude?: number }>({});
  const fetchingMoreRef = useRef(false);

  const activeBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const activeFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const res = await categoriesApi.getAll();
        const raw = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.items)
            ? res.data.items
            : Array.isArray(res)
              ? res
              : [];

        if (active) {
          setCategories(raw);
        }
      } catch {
        // Categories are optional enhancement; feed continues normally
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const fetchFeedPage = useCallback(
    async (page: number, mode: "initial" | "refresh" | "more") => {
      try {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);
        if (mode === "more") setLoadingMore(true);

        if (mode !== "more") {
          setError("");
          try {
            const location = await getCurrentLocation();
            coordsRef.current = {
              latitude: location.latitude,
              longitude: location.longitude,
            };
            setLocationUnavailable(false);
          } catch {
            coordsRef.current = {};
            setLocationUnavailable(true);
          }
        }

        const response = await feedApi.getFeed(
          coordsRef.current.latitude,
          coordsRef.current.longitude,
          page,
          PAGE_LIMIT,
        );

        const items: any[] = response?.data?.items ?? [];
        const pagination = response?.data?.pagination;

        const nextHasMore =
          typeof pagination?.hasNextPage === "boolean"
            ? pagination.hasNextPage
            : typeof pagination?.totalPages === "number"
              ? page < pagination.totalPages
              : items.length >= PAGE_LIMIT;

        setHasMore(nextHasMore);
        pageRef.current = page;

        if (mode === "more") {
          setPlaces((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const uniqueNext = items.filter(
              (item) => !existingIds.has(item.id),
            );
            return [...prev, ...uniqueNext];
          });
        } else {
          setPlaces(items);
        }
      } catch (err: any) {
        console.log("Feed Error:", err.response?.data ?? err.message);
        if (mode !== "more") {
          setError("Unable to load recommendations right now.");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        fetchingMoreRef.current = false;
      }
    },
    [],
  );

  useEffect(() => {
    fetchFeedPage(1, "initial");
  }, [fetchFeedPage]);

  const handleRefresh = useCallback(() => {
    if (refreshing) return;
    fetchFeedPage(1, "refresh");
  }, [refreshing, fetchFeedPage]);

  const handleLoadMore = useCallback(() => {
    if (
      loading ||
      refreshing ||
      loadingMore ||
      !hasMore ||
      fetchingMoreRef.current
    ) {
      return;
    }

    fetchingMoreRef.current = true;
    fetchFeedPage(pageRef.current + 1, "more");
  }, [loading, refreshing, loadingMore, hasMore, fetchFeedPage]);

  const filteredPlaces = useMemo(() => {
    let list = places;

    if (selectedCategory !== "all") {
      list = list.filter((item) => {
        const catId = item.category?.id ?? item.categoryId;
        const catSlug = item.category?.slug;
        const catName = item.category?.name;
        return (
          catId === selectedCategory ||
          catSlug === selectedCategory ||
          catName === selectedCategory
        );
      });
    }

    if (sortMode === "nearest") {
      return [...list].sort((a, b) => {
        const da = a.distance ?? Number.MAX_SAFE_INTEGER;
        const db = b.distance ?? Number.MAX_SAFE_INTEGER;
        return da - db;
      });
    }

    if (sortMode === "top_rated") {
      return [...list].sort((a, b) => {
        const ra = Number(a.averageRating ?? 0);
        const rb = Number(b.averageRating ?? 0);
        if (rb !== ra) return rb - ra;
        return Number(b.totalReviews ?? 0) - Number(a.totalReviews ?? 0);
      });
    }

    return list;
  }, [places, selectedCategory, sortMode]);

  const renderFeedHeader = () => (
    <View
      style={[
        styles.feedHeader,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      {/* Category Rail */}
      {categories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRail}
        >
          <Pressable
            onPress={() => setSelectedCategory("all")}
            style={[
              styles.categoryChip,
              {
                backgroundColor:
                  selectedCategory === "all" ? activeBg : colors.surface,
                borderColor:
                  selectedCategory === "all" ? activeBg : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.categoryChipText,
                {
                  color:
                    selectedCategory === "all"
                      ? activeFg
                      : colors.textSecondary,
                },
              ]}
            >
              All
            </Text>
          </Pressable>

          {categories.map((cat) => {
            const key = cat.id || cat.slug || cat.name;
            const active = selectedCategory === key;

            return (
              <Pressable
                key={key}
                onPress={() => setSelectedCategory(key)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? activeBg : colors.surface,
                    borderColor: active ? activeBg : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: active ? activeFg : colors.textSecondary },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Sort Row */}
      <View style={styles.sortRow}>
        <View style={styles.sortTabs}>
          {SORT_OPTIONS.map((opt) => {
            const active = sortMode === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setSortMode(opt.key)}
                hitSlop={6}
                style={[
                  styles.sortTab,
                  active && {
                    borderBottomColor: activeBg,
                    borderBottomWidth: 2,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sortTabText,
                    {
                      color: active ? colors.text : colors.textMuted,
                      fontWeight: active ? "700" : "500",
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.countBadge}>
          <SlidersHorizontal
            size={12}
            strokeWidth={2}
            color={colors.textMuted}
          />
          <Text style={[styles.countText, { color: colors.textMuted }]}>
            {filteredPlaces.length}
          </Text>
        </View>
      </View>

      {/* Non-blocking Location Notice */}
      {locationUnavailable ? (
        <Pressable
          onPress={handleRefresh}
          style={[
            styles.locationBanner,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <MapPinOff size={15} strokeWidth={2} color={colors.textSecondary} />
          <Text
            numberOfLines={1}
            style={[styles.locationBannerText, { color: colors.textSecondary }]}
          >
            Location unavailable — showing general feed. Tap to retry.
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (loading && places.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <FlatList
          data={[1, 2, 3]}
          keyExtractor={(item) => item.toString()}
          renderItem={() => <FeedSkeleton />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }

  if (error && places.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.emptyWrap}>
          <View
            style={[
              styles.emptyIconCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Compass size={26} strokeWidth={1.8} color={colors.text} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Couldn&apos;t load feed
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {error}
          </Text>
          <Pressable
            onPress={() => fetchFeedPage(1, "initial")}
            style={({ pressed }) => [
              styles.primaryAction,
              {
                backgroundColor: activeBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <RefreshCw size={15} strokeWidth={2.2} color={activeFg} />
            <Text style={[styles.primaryActionText, { color: activeFg }]}>
              Try Again
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredPlaces}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <FeedCard place={item} />}
        ListHeaderComponent={renderFeedHeader}
        ListEmptyComponent={
          selectedCategory !== "all" ? (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No places in this category
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                Switch back to all categories or pull down to refresh your feed.
              </Text>
              <Pressable
                onPress={() => setSelectedCategory("all")}
                style={({ pressed }) => [
                  styles.primaryAction,
                  {
                    backgroundColor: activeBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.primaryActionText, { color: activeFg }]}>
                  Show All Places
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <View
                style={[
                  styles.emptyIconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Compass size={26} strokeWidth={1.8} color={colors.text} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Nothing nearby yet
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                No local spots have been shared around this area yet. Be the
                first to add one.
              </Text>
              <View style={styles.emptyActionsRow}>
                <Pressable
                  onPress={() => router.replace("/(tabs)/add")}
                  style={({ pressed }) => [
                    styles.primaryAction,
                    {
                      backgroundColor: activeBg,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Plus size={16} strokeWidth={2.4} color={activeFg} />
                  <Text style={[styles.primaryActionText, { color: activeFg }]}>
                    Add a Place
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleRefresh}
                  style={({ pressed }) => [
                    styles.secondaryAction,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <RefreshCw size={15} strokeWidth={2} color={colors.text} />
                  <Text
                    style={[styles.secondaryActionText, { color: colors.text }]}
                  >
                    Refresh
                  </Text>
                </Pressable>
              </View>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={colors.textMuted} />
            </View>
          ) : null
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          filteredPlaces.length === 0 && styles.listEmptyGrow,
        ]}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.45}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
            colors={[activeBg]}
            progressBackgroundColor={colors.surfaceElevated}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 24,
  },
  listEmptyGrow: {
    flexGrow: 1,
  },
  feedHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  categoryRail: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 2,
  },
  sortTabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  sortTab: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  sortTabText: {
    fontSize: 13,
    letterSpacing: -0.1,
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: "600",
  },
  locationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  locationBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "500",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.4,
    textAlign: "center",
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  emptyActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 22,
  },
  primaryAction: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 999,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryAction: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: "600",
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: "center",
  },
  skeletonCard: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 20,
  },
  skeletonHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  skeletonAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  skeletonHeaderLines: {
    gap: 6,
  },
  skeletonName: {
    width: 120,
    height: 13,
    borderRadius: 6,
  },
  skeletonSubline: {
    width: 84,
    height: 10,
    borderRadius: 5,
  },
  skeletonBody: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 8,
  },
  skeletonTitle: {
    width: "52%",
    height: 16,
    borderRadius: 6,
  },
  skeletonLine: {
    width: "88%",
    height: 12,
    borderRadius: 6,
  },
  skeletonLineShort: {
    width: "60%",
    height: 12,
    borderRadius: 6,
  },
});
