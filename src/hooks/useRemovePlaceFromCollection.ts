import { useMutation, useQueryClient } from "@tanstack/react-query";
import { collectionApi } from "../api/collection.api";

interface RemovePlacePayload {
  collectionId: string;
  placeId: string;
}

export const useRemovePlaceFromCollection = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ collectionId, placeId }: RemovePlacePayload) =>
      collectionApi.removePlace(collectionId, placeId),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["collection", variables.collectionId],
      });

      queryClient.invalidateQueries({
        queryKey: ["my-collections"],
      });
    },
  });
};
