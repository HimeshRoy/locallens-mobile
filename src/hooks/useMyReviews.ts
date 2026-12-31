import { useQuery } from "@tanstack/react-query";

import { authApi } from "../api/auth.api";

export const useMyReviews = (enabled = true) => {
  return useQuery({
    queryKey: ["my-reviews"],
    queryFn: authApi.getMyReviews,
    enabled,
  });
};
