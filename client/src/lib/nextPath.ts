/** Where to go after signing in. Only a path on this site, so a link cannot send people elsewhere. */
export const nextPath = (search: string, fallback = "/home") => {
  const path = new URLSearchParams(search).get("next") ?? "";
  return /^\/(?![/\\])[^\s\\]*$/.test(path) ? path : fallback;
};

export const loginPath = (returnTo: string) => `/login?${new URLSearchParams({ next: returnTo })}`;
