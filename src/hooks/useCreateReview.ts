import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewApi } from "../api/reviews.api";

export const useCreateReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reviewApi.create,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["place-reviews"],
      });

      queryClient.invalidateQueries({
        queryKey: ["place"],
      });

      queryClient.invalidateQueries({
        queryKey: ["places"],
      });
    },
  });
};