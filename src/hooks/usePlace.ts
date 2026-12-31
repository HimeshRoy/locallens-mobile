import { useQuery } from "@tanstack/react-query";

import { placesApi } from "../api/places.api";

export const usePlace = (slug?: string) => {
  return useQuery({
    queryKey: ["place", slug],
    queryFn: () => placesApi.getBySlug(slug!),
    enabled: !!slug,
  });
};