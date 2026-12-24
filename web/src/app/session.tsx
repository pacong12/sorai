import { parsePlatformRole } from "@domain/platform-roles";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { z } from "zod";
import { takeChoice } from "@/lib/return-to";
import { api } from "@/lib/api";
import { ShellSkeleton } from "@/components/loading";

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
  const navigate = useRef(useNavigate());
  useEffect(() => {
    void api("/session", sessionSchema).then((result) => {
      if (!result.ok) return;
      setUser(result.data.user);
      const choice = takeChoice();
      if (choice) void navigate.current(choice, { replace: true });
    });
  }, []);
  if (!user) return <ShellSkeleton />;
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}
