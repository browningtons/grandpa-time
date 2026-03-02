import { useQuery } from "@tanstack/react-query";
import { getOrCreateProfile } from "../lib/api";

export function useProfile(userId?: string) {
  return useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => getOrCreateProfile(userId as string),
    enabled: Boolean(userId),
  });
}
