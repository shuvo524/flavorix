import { useSyncExternalStore } from "react";

/**
 * Hydration-safe "mounted" flag without setState-in-effect: false on the
 * server (and during hydration), true on the client after hydration.
 * Use it to gate anything that reads browser-only state (localStorage
 * persisted Zustand stores) so server and client render identically.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
