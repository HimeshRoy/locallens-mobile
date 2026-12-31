import { useMutation, useQueryClient } from "@tanstack/react-query";
import { collectionApi } from "../api/collection.api";

interface AddPlacePayload {
  collectionId: string;
  placeId: string;
}

export const useAddPlaceToCollection = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ collectionId, placeId }: AddPlacePayload) =>
      collectionApi.addPlace(collectionId, placeId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["my-collections"],
      });

      queryClient.invalidateQueries({
        queryKey: ["collections"],
      });
    },
  });
};
