import { useQuery } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";

export const useMyProfile = (enabled = true) => {
  return useQuery({
    queryKey: ["profile"],
    queryFn: authApi.getMe,
    enabled,
  });
};