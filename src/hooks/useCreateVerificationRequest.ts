import { useMutation, useQueryClient } from "@tanstack/react-query";
import { verificationRequestApi } from "../api/verification-request.api";

export const useCreateVerificationRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: verificationRequestApi.create,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["verification-eligibility"],
      });

      queryClient.invalidateQueries({
        queryKey: ["verification-requests"],
      });

      queryClient.invalidateQueries({
        queryKey: ["profile"],
      });
    },
  });
};