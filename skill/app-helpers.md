# App helpers

Four small helpers for an app's own code: new ids, the session token, sign-in links, and an Apollo result read by `LoadState`.

Part of the cubeui skill. Read [SKILL.md](SKILL.md) first. The small pieces every app's `lib/` had
a copy of. None imports a router, a data library or an auth library.

## New ids

`@cubeui/new-id` installs `@/lib/new-id`. `newId()` is a UUIDv7 for a row made here: one shown
before the server has answered, or one that only lives in this tab.

```tsx
const id = newId();
createTodo({ variables: { id, title }, optimisticResponse: { createTodo: { id, title } } });
```

- Use it instead of `crypto.randomUUID()`, which is undefined over plain HTTP at a LAN address and
  is never noticed on `localhost`. Delete an app's own `clientId` or `newId`.
- Ids sort in the order this tab made them, so a primary key's index stays in order.
- **It is not a secret.** A v7 id tells when it was made. A token or a share link comes from the
  server as random bytes.
- On React Native it needs `crypto.getRandomValues`: import `react-native-get-random-values` at the
  app's entry. Without it `newId()` throws and says so.

## Session token

`@cubeui/session-token` installs `@/lib/session-token`. Make the app's token once, in a module of
its own, under **the key the app already uses**: another key signs everyone out.

```ts
// lib/auth.ts
export const sessionToken = createSessionToken("engrafo_token");
```

| Call | Gives |
|---|---|
| `sessionToken.get()` | The token or `null`, for a request's `Authorization` header |
| `sessionToken.set(token)`, `.clear()` | Keeps or forgets it. Where storage is blocked it lasts for the page load |
| `sessionToken.useToken()` | The token in a component, which renders again when it changes here or in another tab |
| `sessionToken.subscribe(listener)` | The same outside React. Returns the unsubscribe |

It is `localStorage` in a browser. On a device the token lasts until the app closes unless you pass
a synchronous store: `createSessionToken(key, { storage })`. An async store does not fit.

**The gate in front of signed-in pages is the app's own**, because the shell and the router are.
There is no `RequireAuth` to install; it is this, and `useToken` is what makes a sign-out in
another tab close this one:

```tsx
export function RequireAuth({ contentSlot }: RequireAuthProps) {
  const token = sessionToken.useToken();
  return token ? <AppLayout contentSlot={contentSlot} /> : <Navigate to="/login" replace />;
}
```

**Sign out with `endSession`.** It ends the session on the server, forgets the token, empties the
cache and goes to sign-in, in that order, and reaches sign-in whatever fails. Clearing the token
alone leaves a copy of it working until the session expires.

```tsx
const signOut = () =>
  endSession({
    revoke: () => signOutMutation(),
    token: sessionToken,
    clearCache: () => client.clearStore(),
    goToLogin: () => navigate("/login", { replace: true }),
  });
```

A server that refuses is ignored, and one that does not answer is waited on for 5 seconds. If
`clearCache` fails, the promise rejects with its error after going to sign-in.

## Sign-in links

`@cubeui/magic-link` installs `@/lib/magic-link`. `magicLinkSearch(link, window.location.origin)`
is the query string of a link the server handed back (`?token=…`), or `null` for one that is not a
URL. Follow it on this origin: the server may have built the link for another address.

```tsx
const search = magicLinkSearch(link, window.location.origin);
return search === null ? <p>{link}</p> : <Link to={`/auth/verify${search}`}>Sign in</Link>;
```

## Apollo results

`@cubeui/query-like` installs `@/lib/query-like`. `queryLike(result)` is an Apollo `useQuery`
result in the shape [`LoadState`](layout/lists.md#loadstate) takes. TanStack Query's result already
fits, so it needs nothing.

```tsx
const result = useQuery(ROLES);
<LoadState query={queryLike(result)} what="your roles" count={roles.length} />
```

Pending and failed count only while there is nothing to show, so a failed poll keeps the list.
