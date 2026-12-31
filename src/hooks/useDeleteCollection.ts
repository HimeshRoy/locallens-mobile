import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { collectionApi } from "../api/collection.api";

export const useDeleteCollection =
  () => {
    const queryClient =
      useQueryClient();

    return useMutation({
      mutationFn: (
        collectionId: string,
      ) =>
        collectionApi.remove(
          collectionId,
        ),

      onSuccess: (
        _data,
        collectionId,
      ) => {
        queryClient.removeQueries({
          queryKey: [
            "collection",
            collectionId,
          ],
        });

        queryClient.invalidateQueries({
          queryKey: ["my-collections"],
        });

        queryClient.invalidateQueries({
          queryKey: ["collections"],
        });
      },
    });
  };