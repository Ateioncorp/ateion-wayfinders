const KEY = "wf_signed_in";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/**
 * Remembers only that someone signed in on this browser, so guests do not trigger requests that
 * must fail. It is not a token and gives no access: the httpOnly cookies decide.
 */
export const sessionHint = {
  get: () => {
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return false; // storage is blocked
    }
  },
  set: () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Storage is blocked: the visitor is signed in, but the header will not show it.
    }
    notify();
  },
  clear: () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Nothing was stored.
    }
    notify();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener); // sign-in or sign-out in another tab
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  },
};
