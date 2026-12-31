import { useQuery } from "@tanstack/react-query";
import { userApi } from "../api/user.api";

export const useCheckUsername = (
  username: string,
  enabled = true,
) => {
  const value = username.trim();

  return useQuery({
    queryKey: ["check-username", value],
    queryFn: () => userApi.checkUsername(value),
    enabled: enabled && value.length >= 3,
  });
};