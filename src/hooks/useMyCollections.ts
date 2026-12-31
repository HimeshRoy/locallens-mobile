import { useQuery } from "@tanstack/react-query";

import { collectionApi } from "../api/collection.api";

export const useMyCollections = (enabled = true) => {
  return useQuery({
    queryKey: ["my-collections"],
    queryFn: collectionApi.getMine,
    enabled,
  });
};