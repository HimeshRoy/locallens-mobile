import {
  ArrowUpLeft,
  ArrowUpRight,
  Clock,
  Compass,
  SearchX,
} from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { categoriesApi } from "@/api/categories.api";
import { searchApi } from "@/api/search.api";
import SearchBar from "@/components/search/SearchBar";
import SearchResultCard from "@/components/search/SearchResultCard";
import { useAppTheme } from "@/hooks/use-theme";
import { useDebounce } from "@/hooks/useDebounce";
import { useRecentSearches } from "@/hooks/useRecentSearches";

const BRAND_BLUE = "#1D4ED8";

type ResultFilter = "all" | "top_rated" | "verified";

interface CategoryItem {
  id: string;
  name: string;
  slug?: string;
}

const FILTER_OPTIONS: { key: ResultFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "top_rated", label: "Top Rated" },
  { key: "verified", label: "Verified" },
];

function SearchResultSkeleton() {
  const { colors } = useAppTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 720,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 720,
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
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pulse,
        },
      ]}
    >
      <View
        style={[styles.skeletonImage, { backgroundColor: colors.background }]}
      />

      <View style={styles.skeletonContent}>
        <View
          style={[styles.skeletonTitle, { backgroundColor: colors.background }]}
        />
        <View
          style={[
            styles.skeletonLocation,
            { backgroundColor: colors.background },
          ]}
        />
        <View
          style={[styles.skeletonMeta, { backgroundColor: colors.background }]}
        />
      </View>
    </Animated.View>
  );
}

export default function SearchScreen() {
  const { colors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<ResultFilter>("all");
  const [loading, setLoading] = useState(false);

  const debouncedQuery = useDebounce(query, 280);
  const { recentSearches, addSearch, clearSearches } = useRecentSearches();

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const trimmedQuery = query.trim();
  const trimmedDebounced = debouncedQuery.trim();
  const isDiscoveryMode = trimmedQuery.length === 0;
  const isTypingPending =
    trimmedQuery.length > 0 && trimmedQuery !== trimmedDebounced;

  // 2-column category grid math
  const categoryCardWidth = Math.floor((width - 32 - 10) / 2);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const res = await categoriesApi.getAll();
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.items)
            ? res.data.items
            : Array.isArray(res)
              ? res
              : [];

        if (active) {
          setCategories(list);
        }
      } catch {
        // Categories are optional; discovery still works with recent searches
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const runSearch = async () => {
      if (!trimmedDebounced) {
        setResults([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await searchApi.searchPlaces(trimmedDebounced);

        if (cancelled) return;

        const places = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.items)
            ? response.data.items
            : [];

        setResults(places);
      } catch (error: any) {
        if (cancelled) return;
        console.log("Search Error:", error.response?.data ?? error.message);
        setResults([]);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    runSearch();
    return () => {
      cancelled = true;
    };
  }, [trimmedDebounced]);

  const filteredResults = useMemo(() => {
    if (activeFilter === "verified") {
      return results.filter((item) => Boolean(item.isVerified));
    }

    if (activeFilter === "top_rated") {
      return [...results].sort((a, b) => {
        const ra = Number(a.averageRating ?? 0);
        const rb = Number(b.averageRating ?? 0);
        if (rb !== ra) return rb - ra;
        return Number(b.totalReviews ?? 0) - Number(a.totalReviews ?? 0);
      });
    }

    return results;
  }, [results, activeFilter]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (!value.trim()) {
      setActiveFilter("all");
    }
  };

  const handleSubmit = () => {
    if (!trimmedQuery) return;
    addSearch(trimmedQuery);
    Keyboard.dismiss();
  };

  const handleSelectQuickQuery = (term: string) => {
    setActiveFilter("all");
    setQuery(term);
    addSearch(term);
    Keyboard.dismiss();
  };

  const handleReset = () => {
    setQuery("");
    setActiveFilter("all");
    Keyboard.dismiss();
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Top Search Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {isDiscoveryMode ? (
          <View style={styles.titleBlock}>
            <Text style={[styles.pageTitle, { color: colors.text }]}>
              Explore
            </Text>
            <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
              Search places, neighborhoods, or categories near you.
            </Text>
          </View>
        ) : null}

        <SearchBar
          value={query}
          onChange={handleQueryChange}
          onSubmit={handleSubmit}
          onCancel={handleReset}
          loading={loading || isTypingPending}
        />

        {/* Result Filter Row */}
        {!isDiscoveryMode &&
        !loading &&
        !isTypingPending &&
        results.length > 0 ? (
          <View style={styles.filterBar}>
            <View style={styles.filterPills}>
              {FILTER_OPTIONS.map((opt) => {
                const active = activeFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setActiveFilter(opt.key)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? accentBg : colors.surface,
                        borderColor: active ? accentBg : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? accentFg : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.resultCount, { color: colors.textMuted }]}>
              {filteredResults.length}{" "}
              {filteredResults.length === 1 ? "result" : "results"}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Discovery Mode (Empty Query) */}
      {isDiscoveryMode ? (
        <ScrollView
          style={styles.discoveryScroll}
          contentContainerStyle={styles.discoveryContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Recent Searches */}
          {recentSearches.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  RECENT SEARCHES
                </Text>

                <Pressable onPress={clearSearches} hitSlop={8}>
                  <Text style={[styles.clearText, { color: colors.danger }]}>
                    Clear all
                  </Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.recentCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {recentSearches.map((item, index) => {
                  const isLast = index === recentSearches.length - 1;

                  return (
                    <View key={item}>
                      <Pressable
                        onPress={() => handleSelectQuickQuery(item)}
                        style={({ pressed }) => [
                          styles.recentRow,
                          pressed && { backgroundColor: colors.surfacePressed },
                        ]}
                      >
                        <Clock
                          size={15}
                          strokeWidth={2}
                          color={colors.iconMuted}
                        />
                        <Text
                          numberOfLines={1}
                          style={[styles.recentText, { color: colors.text }]}
                        >
                          {item}
                        </Text>
                        <ArrowUpLeft
                          size={15}
                          strokeWidth={2}
                          color={colors.iconMuted}
                        />
                      </Pressable>

                      {!isLast ? (
                        <View
                          style={[
                            styles.rowDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Browse Categories */}
          {categories.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  BROWSE CATEGORIES
                </Text>
              </View>

              <View style={styles.categoryGrid}>
                {categories.map((cat) => (
                  <Pressable
                    key={cat.id || cat.slug || cat.name}
                    onPress={() => handleSelectQuickQuery(cat.name)}
                    style={({ pressed }) => [
                      styles.categoryCard,
                      {
                        width: categoryCardWidth,
                        backgroundColor: pressed
                          ? colors.surfacePressed
                          : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.categoryName, { color: colors.text }]}
                    >
                      {cat.name}
                    </Text>
                    <ArrowUpRight
                      size={15}
                      strokeWidth={2}
                      color={colors.iconMuted}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Clean Fallback When No History or Categories */}
          {recentSearches.length === 0 && categories.length === 0 ? (
            <View style={styles.emptyBlock}>
              <View
                style={[
                  styles.emptyIconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Compass size={26} strokeWidth={1.7} color={colors.iconMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Find your next spot
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
                Search by place name, city, or neighborhood to explore local
                recommendations.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      ) : loading || isTypingPending ? (
        /* Loading Skeletons */
        <FlatList
          data={[1, 2, 3, 4, 5]}
          keyExtractor={(item) => String(item)}
          renderItem={() => <SearchResultSkeleton />}
          contentContainerStyle={styles.resultsList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      ) : filteredResults.length === 0 ? (
        /* Empty Results State */
        <View style={styles.emptyBlock}>
          <View
            style={[
              styles.emptyIconCircle,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <SearchX size={26} strokeWidth={1.7} color={colors.iconMuted} />
          </View>

          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {activeFilter === "verified" && results.length > 0
              ? "No verified matches"
              : "No places found"}
          </Text>

          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            {activeFilter === "verified" && results.length > 0
              ? `None of the results for "${trimmedDebounced}" are verified yet.`
              : `We couldn't find any places matching "${trimmedDebounced}". Try another keyword.`}
          </Text>

          <Pressable
            onPress={
              activeFilter !== "all" && results.length > 0
                ? () => setActiveFilter("all")
                : handleReset
            }
            style={({ pressed }) => [
              styles.emptyCta,
              {
                backgroundColor: accentBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.emptyCtaText, { color: accentFg }]}>
              {activeFilter !== "all" && results.length > 0
                ? "Show All Results"
                : "Clear Search"}
            </Text>
          </Pressable>
        </View>
      ) : (
        /* Live Results List */
        <FlatList
          data={filteredResults}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <SearchResultCard
              place={item}
              onBeforeNavigate={() => {
                if (trimmedDebounced) {
                  addSearch(trimmedDebounced);
                }
              }}
            />
          )}
          contentContainerStyle={styles.resultsList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleBlock: {
    marginBottom: 14,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  pageSubtitle: {
    marginTop: 4,
    fontSize: 13.5,
    lineHeight: 19,
  },
  filterBar: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  filterPills: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  resultCount: {
    fontSize: 12,
    fontWeight: "600",
  },
  discoveryScroll: {
    flex: 1,
  },
  discoveryContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 26,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  clearText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  recentCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 11,
  },
  recentText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: "500",
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 40,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryCard: {
    height: 54,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  categoryName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: -0.15,
  },
  resultsList: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 10,
  },
  skeletonCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  skeletonImage: {
    width: 84,
    height: 84,
    borderRadius: 13,
  },
  skeletonContent: {
    flex: 1,
    gap: 9,
  },
  skeletonTitle: {
    width: "66%",
    height: 15,
    borderRadius: 6,
  },
  skeletonLocation: {
    width: "82%",
    height: 12,
    borderRadius: 6,
  },
  skeletonMeta: {
    width: "44%",
    height: 18,
    borderRadius: 9,
  },
  emptyBlock: {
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
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  emptySubtitle: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  emptyCta: {
    marginTop: 20,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCtaText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
