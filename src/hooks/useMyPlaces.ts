import { useQuery } from "@tanstack/react-query";

import { placesApi } from "../api/places.api";

export const useMyPlaces = (enabled = true) => {
  return useQuery({
    queryKey: ["my-places"],
    queryFn: placesApi.getMine,
    enabled,
  });
};