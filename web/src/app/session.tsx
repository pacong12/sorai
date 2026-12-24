import { parsePlatformRole } from "@domain/platform-roles";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { api } from "@/lib/api";
import { m } from "@/lib/i18n";

const sessionSchema = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string(), emailVerified: z.boolean(), platformRole: z.string().transform(parsePlatformRole) }),
});
export type SessionUser = z.infer<typeof sessionSchema>["user"];

const SessionContext = createContext<SessionUser | null>(null);

export function useSessionUser(): SessionUser {
  const user = useContext(SessionContext);
  if (!user) throw new Error("useSessionUser outside SessionProvider");
  return user;
}

/** Loads the signed-in user once; an expired session is redirected to /login by the API client. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    void api("/session", sessionSchema).then((result) => {
      if (result.ok) setUser(result.data.user);
    });
  }, []);
  if (!user) return <div className="p-6 text-sm text-muted-foreground">{m.loading}</div>;
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}
