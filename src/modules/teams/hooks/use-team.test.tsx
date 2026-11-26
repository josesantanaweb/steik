import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTeam } from "@/lib/api/teams";
import { useTeam } from "./use-team";

vi.mock("@/lib/api/teams", () => ({
  getTeam: vi.fn(),
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("useTeam", () => {
  beforeEach(() => {
    vi.mocked(getTeam).mockReset();
    queryClient.clear();
  });

  it("returns the requested team from the API", async () => {
    vi.mocked(getTeam).mockResolvedValue({
      id: "arsenal-id",
      slug: "arsenal",
      name: "Arsenal",
      league: { id: "premier-league", name: "Premier League" },
      logo: "/images/teams/arsenal.png",
      form: [],
    });

    const { result } = renderHook(() => useTeam("arsenal"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getTeam).toHaveBeenCalledWith("arsenal");
    expect(result.current.data?.name).toBe("Arsenal");
  });

  it("does not fetch when the slug is empty", () => {
    const { result } = renderHook(() => useTeam(""), { wrapper });

    expect(result.current.fetchStatus).toBe("idle");
    expect(getTeam).not.toHaveBeenCalled();
  });
});
