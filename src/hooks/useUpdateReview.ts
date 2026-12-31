import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewApi } from "../api/reviews.api";

export const useUpdateReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      reviewId,
      payload,
    }: {
      reviewId: string;
      payload: {
        rating?: number;
        comment?: string;
      };
    }) => reviewApi.update(reviewId, payload),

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