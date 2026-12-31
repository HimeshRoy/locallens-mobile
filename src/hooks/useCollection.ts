import { useQuery } from "@tanstack/react-query";
import { collectionApi } from "../api/collection.api";

export const useCollection = (
  collectionId?: string,
) => {
  return useQuery({
    queryKey: [
      "collection",
      collectionId,
    ],
    queryFn: () =>
      collectionApi.getById(
        collectionId!,
      ),
    enabled: !!collectionId,
  });
};