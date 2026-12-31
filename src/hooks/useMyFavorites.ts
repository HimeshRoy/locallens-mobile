import { useQuery } from "@tanstack/react-query";

import { favoriteApi } from "../api/favorites.api";

export const useMyFavorites = () => {
  return useQuery({
    queryKey: ["my-favorites"],
    queryFn: favoriteApi.getMine,
  });
};