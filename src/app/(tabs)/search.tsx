import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useEffect, useState } from "react";
import { Search } from "lucide-react-native";

import SearchBar from "../../components/search/SearchBar";
import SearchResultCard from "../../components/search/SearchResultCard";
import { searchApi } from "../../api/search.api";
import { useDebounce } from "../../hooks/useDebounce";
import { useRecentSearches } from "../../hooks/useRecentSearches";

function SearchResultSkeleton() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />

      <View style={styles.skeletonContent}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonLocation} />
        <View style={styles.skeletonRating} />
      </View>
    </View>
  );
}

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const debouncedQuery = useDebounce(query, 300);

  const {
    recentSearches,
    addSearch,
    clearSearches,
  } = useRecentSearches();

  useEffect(() => {
    let cancelled = false;

    const search = async () => {
      const trimmedQuery = debouncedQuery.trim();

      if (!trimmedQuery) {
        setResults([]);
        setSuggestions([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const response = await searchApi.searchPlaces(
          trimmedQuery,
        );

        if (cancelled) return;

        const places = response?.data ?? [];

        setResults(places);
        setSuggestions(places.slice(0, 5));
      } catch (error: any) {
        if (cancelled) return;

        console.log(
          "Search Error:",
          error.response?.data ?? error.message,
        );

        setResults([]);
        setSuggestions([]);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    search();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const handleSearchChange = (value: string) => {
    setQuery(value);
    setShowSuggestions(true);
  };

  const handleSubmit = () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) return;

    addSearch(trimmedQuery);
    setShowSuggestions(false);
  };

  const handleSuggestionPress = (place: any) => {
    addSearch(place.name);
    setQuery(place.name);
    setShowSuggestions(false);
  };

  const handleRecentSearchPress = (search: string) => {
    setQuery(search);
    setShowSuggestions(true);
  };

  const showRecent = !query.trim();

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrapper}>
        <SearchBar
          value={query}
          onChange={handleSearchChange}
          onSubmit={handleSubmit}
        />
      </View>

      {showSuggestions &&
        suggestions.length > 0 &&
        debouncedQuery.trim().length > 0 && (
          <View style={styles.suggestions}>
            {suggestions.map((place) => (
              <Pressable
                key={place.id}
                onPress={() => handleSuggestionPress(place)}
                style={styles.suggestion}
              >
                <Search
                  size={18}
                  color="#a1a1aa"
                />

                <View style={styles.suggestionContent}>
                  <Text
                    style={styles.suggestionName}
                    numberOfLines={1}
                  >
                    {place.name}
                  </Text>

                  <Text
                    style={styles.suggestionLocation}
                    numberOfLines={1}
                  >
                    {place.city}, {place.state}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}

      {showRecent && (
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text style={styles.recentTitle}>
              Recent Searches
            </Text>

            {recentSearches.length > 0 && (
              <Pressable onPress={clearSearches}>
                <Text style={styles.clearText}>
                  Clear
                </Text>
              </Pressable>
            )}
          </View>

          {recentSearches.length === 0 ? (
            <View style={styles.emptyRecent}>
              <Search
                size={55}
                color="#d4d4d8"
              />

              <Text style={styles.emptyRecentText}>
                No recent searches.
              </Text>
            </View>
          ) : (
            <View style={styles.recentList}>
              {recentSearches.map((item) => (
                <Pressable
                  key={item}
                  onPress={() =>
                    handleRecentSearchPress(item)
                  }
                  style={styles.recentItem}
                >
                  <Search
                    size={17}
                    color="#71717a"
                  />

                  <Text style={styles.recentItemText}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {debouncedQuery.trim().length > 0 && loading && (
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(item) => item.toString()}
          renderItem={() => <SearchResultSkeleton />}
          contentContainerStyle={styles.resultsContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {debouncedQuery.trim().length > 0 &&
        !loading &&
        results.length === 0 && (
          <View style={styles.noResults}>
            <Search
              size={55}
              color="#d4d4d8"
            />

            <Text style={styles.noResultsTitle}>
              No places found
            </Text>

            <Text style={styles.noResultsText}>
              Try another keyword.
            </Text>
          </View>
        )}

      {debouncedQuery.trim().length > 0 &&
        !loading &&
        results.length > 0 && (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <SearchResultCard place={item} />
            )}
            contentContainerStyle={styles.resultsContent}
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
    backgroundColor: "#ffffff",
  },

  searchWrapper: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },

  suggestions: {
    marginHorizontal: 16,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 18,
  },

  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f5",
  },

  suggestionContent: {
    flex: 1,
    minWidth: 0,
  },

  suggestionName: {
    fontSize: 15,
    fontWeight: "500",
    color: "#18181b",
  },

  suggestionLocation: {
    marginTop: 3,
    fontSize: 13,
    color: "#71717a",
  },

  recentSection: {
    paddingHorizontal: 16,
    marginTop: 22,
  },

  recentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  recentTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#18181b",
  },

  clearText: {
    fontSize: 14,
    color: "#ef4444",
  },

  recentList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: "#f4f4f5",
    borderRadius: 999,
  },

  recentItemText: {
    fontSize: 14,
    color: "#3f3f46",
  },

  emptyRecent: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },

  emptyRecentText: {
    marginTop: 12,
    fontSize: 14,
    color: "#71717a",
  },

  resultsContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
  },

  skeletonCard: {
    flexDirection: "row",
    width: "100%",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f5",
  },

  skeletonImage: {
    width: 90,
    height: 90,
    borderRadius: 14,
    backgroundColor: "#e4e4e7",
  },

  skeletonContent: {
    flex: 1,
    paddingLeft: 14,
    justifyContent: "center",
  },

  skeletonTitle: {
    width: "65%",
    height: 17,
    borderRadius: 6,
    backgroundColor: "#e4e4e7",
    marginBottom: 12,
  },

  skeletonLocation: {
    width: "80%",
    height: 13,
    borderRadius: 6,
    backgroundColor: "#e4e4e7",
    marginBottom: 10,
  },

  skeletonRating: {
    width: "35%",
    height: 13,
    borderRadius: 6,
    backgroundColor: "#e4e4e7",
  },

  noResults: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 70,
  },

  noResultsTitle: {
    marginTop: 14,
    fontSize: 22,
    fontWeight: "600",
    color: "#18181b",
  },

  noResultsText: {
    marginTop: 6,
    fontSize: 14,
    color: "#71717a",
  },
});