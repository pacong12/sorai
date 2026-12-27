const KEY = "return_to"

/** A visitor who picked a template or opened an invitation to help or the planner before signing in continues with it afterwards, also through Google or a new account. */
export function rememberChoice(): void {
  const { pathname, search } = window.location
  if ((pathname === "/app/pages/new" && search) || pathname.startsWith("/app/join/") || pathname.startsWith("/app/planner")) sessionStorage.setItem(KEY, pathname.slice("/app".length) + search)
}

/** Read once: the next sign-in starts at the dashboard again. */
export function takeChoice(): string | null {
  const path = sessionStorage.getItem(KEY)
  sessionStorage.removeItem(KEY)
  return path
}
