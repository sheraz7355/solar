/** Uploaded files are stored by path, so they keep working if the domain changes. */
export function mediaPath(url) {
  try {
    const { pathname } = new URL(url, window.location.origin);
    return pathname.startsWith("/storage/") ? pathname : url;
  } catch {
    return url;
  }
}
