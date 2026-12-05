import { test } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert";
import type { AuthChangeEvent, Session, SupabaseClient } from "@supabase/supabase-js";
import { watchSavedSession } from "./saved-session";

const remembered = { user: { id: "same-account-next-day" } } as Session;

function harness() {
  let notify: (event: AuthChangeEvent, session: Session | null) => void = () => {};
  let resolve: (value: { data: { session: Session | null }; error: null }) => void = () => {};
  let reject: (error: Error) => void = () => {};
  let unsubscribed = false;
  const pending = new Promise<{ data: { session: Session | null }; error: null }>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  const auth = {
    getSession: () => pending,
    onAuthStateChange: (callback: typeof notify) => {
      notify = callback;
      return { data: { subscription: { unsubscribe: () => { unsubscribed = true; } } } };
    },
  } as Pick<SupabaseClient["auth"], "getSession" | "onAuthStateChange">;
  const sessions: (Session | null)[] = [];
  let ready = 0;
  let errors = 0;
  const stop = watchSavedSession(auth, {
    session: session => sessions.push(session),
    ready: () => { ready++; },
    error: () => { errors++; },
  });
  return {
    sessions, stop,
    notify: (event: AuthChangeEvent, session: Session | null) => notify(event, session),
    restore: (session: Session | null) => resolve({ data: { session }, error: null }),
    fail: () => reject(new Error("Temporary network failure")),
    counts: () => ({ ready, errors, unsubscribed }),
  };
}

test("waits for the saved session to refresh when reopening the next day", async () => {
  const h = harness();
  h.notify("INITIAL_SESSION", null);
  strictEqual(h.counts().ready, 0);
  strictEqual(h.sessions.length, 0);
  h.restore(remembered);
  await new Promise(resolve => setTimeout(resolve, 0));
  strictEqual(h.sessions[0]?.user.id, "same-account-next-day");
  strictEqual(h.counts().ready, 1);
  h.stop();
});

test("a temporary refresh event cannot clear the remembered account", () => {
  const h = harness();
  h.notify("SIGNED_IN", remembered);
  h.notify("TOKEN_REFRESHED", null);
  deepStrictEqual(h.sessions, [remembered]);
  h.stop();
});

test("an explicit logout wins over an older restoration response", async () => {
  const h = harness();
  h.notify("SIGNED_OUT", null);
  h.restore(remembered);
  await new Promise(resolve => setTimeout(resolve, 0));
  deepStrictEqual(h.sessions, [null]);
  h.stop();
});

test("a network failure offers retry instead of treating it as a logout", async () => {
  const h = harness();
  h.fail();
  await new Promise(resolve => setTimeout(resolve, 0));
  strictEqual(h.counts().errors, 1);
  strictEqual(h.counts().ready, 0);
  deepStrictEqual(h.sessions, []);
  h.stop();
});

test("unmount unsubscribes and ignores a late session response", async () => {
  const h = harness();
  h.stop();
  h.restore(remembered);
  await new Promise(resolve => setTimeout(resolve, 0));
  strictEqual(h.counts().unsubscribed, true);
  deepStrictEqual(h.sessions, []);
});