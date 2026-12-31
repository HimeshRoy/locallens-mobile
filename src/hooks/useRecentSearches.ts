import { useState } from "react";

const MAX_RECENT_SEARCHES = 10;

export const useRecentSearches = () => {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const addSearch = (search: string) => {
    const trimmedSearch = search.trim();

    if (!trimmedSearch) return;

    setRecentSearches((current) => {
      const filtered = current.filter(
        (item) => item.toLowerCase() !== trimmedSearch.toLowerCase()
      );

      return [trimmedSearch, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    });
  };

  const clearSearches = () => {
    setRecentSearches([]);
  };

  return {
    recentSearches,
    addSearch,
    clearSearches,
  };
};