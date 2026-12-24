import { useLocation, useNavigation } from "react-router"

/** The screen being opened: while its code downloads this is already the next address, with `loading` true. */
export function useScreenPath(): { pathname: string; loading: boolean } {
  const { pathname } = useLocation()
  const next = useNavigation().location?.pathname
  // The pending address still carries the router's basename.
  return next ? { pathname: next.replace(/^\/app(?=\/|$)/, "") || "/", loading: true } : { pathname, loading: false }
}
