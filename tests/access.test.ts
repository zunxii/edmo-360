import { expect, it, vi } from "vitest";
import { GET } from "../app/api/campaigns/route";
import { supabase } from "../utils/supabase/server";
vi.mock("../utils/supabase/server", () => ({ supabase: vi.fn() }));

it.each([
  [null, 401],
  ["advisor", 403],
  ["missing", 403],
  ["marketing", 200],
] as const)("checks access for %s", async (role, status) => {
  const from = vi.fn(() => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async () => ({
          data: role === "missing" ? null : { role },
        }),
      }),
      order: async () => ({ data: [] }),
    }),
  }));
  vi.mocked(supabase).mockResolvedValue({
    auth: {
      getUser: async () => ({
        data: {
          user: role ? { id: "u", user_metadata: { role: "marketing" } } : null,
        },
      }),
    },
    from,
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  const result = await GET();
  expect(result.status).toBe(status);
  if (status === 200) expect(from).toHaveBeenCalledWith("campaigns");
  else expect(from).not.toHaveBeenCalledWith("campaigns");
});
it("fails closed without a configured database", async () => {
  vi.mocked(supabase).mockResolvedValue(null);
  expect((await GET()).status).toBe(503);
});
