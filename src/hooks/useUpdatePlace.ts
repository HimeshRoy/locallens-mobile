import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placesApi } from "../api/places.api";

export const useUpdatePlace = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      placeId,
      payload,
    }: {
      placeId: string;
      payload: Record<string, any>;
    }) => placesApi.update(placeId, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["my-places"],
      });

      queryClient.invalidateQueries({
        queryKey: ["place", variables.placeId],
      });

      queryClient.invalidateQueries({
        queryKey: ["places"],
      });
    },
  });
};