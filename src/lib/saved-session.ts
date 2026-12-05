import type { SupabaseClient, Session } from "@supabase/supabase-js";

/** Let the auth SDK restore/refresh persisted credentials before showing sign-in. */
export function watchSavedSession(
  auth: Pick<SupabaseClient["auth"], "getSession" | "onAuthStateChange">,
  callbacks: {
    session: (session: Session | null) => void;
    ready: () => void;
    error: () => void;
  },
) {
  let active = true;
  let identityVersion = 0;
  const { data } = auth.onAuthStateChange((event, session) => {
    if (!active || event === "INITIAL_SESSION") return;
    // Only an explicit identity transition may clear the remembered account.
    if (!session && event !== "SIGNED_OUT") return;
    identityVersion++;
    callbacks.session(session);
  });
  const version = identityVersion;
  void auth.getSession().then(({ data: result, error }) => {
    if (!active) return;
    if (error) {
      callbacks.error();
      return;
    }
    if (version === identityVersion) callbacks.session(result.session);
    callbacks.ready();
  }).catch(() => {
    if (active) callbacks.error();
  });
  return () => {
    active = false;
    data.subscription.unsubscribe();
  };
}