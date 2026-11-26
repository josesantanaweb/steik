"use client";

import { useQuery } from "@tanstack/react-query";
import { getTeam } from "@/lib/api/teams";

export const TEAM_QUERY_KEY = (slug: string) => ["teams", slug] as const;

export const useTeam = (slug: string) => {
  return useQuery({
    queryKey: TEAM_QUERY_KEY(slug),
    queryFn: () => getTeam(slug),
    enabled: Boolean(slug),
  });
};
