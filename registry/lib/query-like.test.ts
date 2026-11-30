import { describe, expect, it, vi } from "vitest";
import { queryLike } from "./query-like.ts";

const refetch = vi.fn();
const failure = new Error("no server");

describe("queryLike", () => {
  it("is pending while loading with nothing to show", () => {
    expect(queryLike({ loading: true, refetch })).toEqual({
      isPending: true,
      isError: false,
      error: null,
      refetch,
    });
  });

  it("is failed for an error with nothing to show", () => {
    expect(queryLike({ loading: false, error: failure, refetch })).toMatchObject({
      isPending: false,
      isError: true,
      error: failure,
    });
  });

  it("keeps showing what it has through a refetch and a failed poll", () => {
    const data = { roles: [] };
    expect(queryLike({ data, loading: true, refetch }).isPending).toBe(false);
    expect(queryLike({ data, loading: false, error: failure, refetch }).isError).toBe(false);
  });
});
