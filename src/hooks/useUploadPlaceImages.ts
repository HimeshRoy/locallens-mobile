import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placeImageApi, type MobileImageFile } from "../api/place-image.api";

export const useUploadPlaceImages = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      placeId,
      files,
    }: {
      placeId: string;
      files: MobileImageFile[];
    }) => placeImageApi.upload(placeId, files),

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
