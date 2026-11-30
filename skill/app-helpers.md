# App helpers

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
