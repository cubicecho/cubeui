/**
 * An Apollo result, in the shape `LoadState` reads.
 *
 * `LoadState` takes its query structurally, and TanStack Query's result fits as it is. Apollo's
 * says `loading` and `error` instead, and three apps wrote the same few lines between the two.
 * Nothing here imports Apollo: any result with these four members fits.
 */

/** What `queryLike` needs off a result: Apollo's `useQuery` has it. */
export type ApolloLikeResult = {
  data?: unknown;
  loading: boolean;
  error?: unknown;
  refetch: () => unknown;
};

/**
 * The result as `LoadState`'s `query`.
 *
 * Pending and failed only count while there is nothing to show. A poll that errors or a
 * cache-and-network refetch must not swap a good list for placeholders or an error.
 *
 * @param result - What `useQuery` returned.
 */
export function queryLike(result: ApolloLikeResult) {
  const isEmpty = result.data === undefined;
  return {
    isPending: result.loading && isEmpty,
    isError: Boolean(result.error) && isEmpty,
    error: result.error ?? null,
    refetch: result.refetch,
  };
}
