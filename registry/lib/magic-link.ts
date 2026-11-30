/**
 * Following a sign-in link on this origin.
 *
 * A server on a private network may hand the link straight back rather than email it, and it
 * builds the link from its own idea of where the app is. Opened at a LAN address, the app follows
 * only the link's query string and stays where it is.
 */

/**
 * The query string of a sign-in link, for following it on this origin.
 *
 * @param link - The link the server returned. It may name another origin, or be relative.
 * @param origin - What a relative link is resolved against: `window.location.origin`.
 * @returns `?token=…`, or `null` for a link that cannot be read as a URL.
 */
export function magicLinkSearch(link: string, origin: string): string | null {
  try {
    return new URL(link, origin).search;
  } catch {
    return null;
  }
}
