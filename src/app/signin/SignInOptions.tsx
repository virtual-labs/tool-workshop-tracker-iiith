"use client";

import { signIn } from "next-auth/react";
import { useState, useSyncExternalStore } from "react";

/** True once this page's scripts are running; false while the server-rendered HTML is all there is. */
function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

interface Props {
  google: boolean;
  preview: boolean;
}

export function SignInOptions({ google, preview }: Props) {
  const [busy, setBusy] = useState(false);
  // Until scripts load, a click would submit the form natively. Buttons stay
  // disabled until then, so the passcode can never end up in the address bar.
  const hydrated = useHydrated();
  const disabled = busy || !hydrated;

  if (!google && !preview) {
    return (
      <p className="muted">
        Sign-in isn’t configured on this deployment yet. Add the Google
        credentials to the environment variables (see .env.example).
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {google && (
        <div className="space-y-2">
          <p className="muted">Use the Google account registered for Workshop Tracker.</p>
          {/* Tier 1: the one primary action on this screen */}
          <button
            type="button"
            className="w-full"
            disabled={disabled}
            onClick={() => {
              setBusy(true);
              void signIn("google", { callbackUrl: "/" });
            }}
          >
            Sign in with Google
          </button>
        </div>
      )}

      {preview && (
        <form
          className="space-y-3"
          // POST, never GET: if the form were ever submitted natively, its
          // fields must not be put into the web address.
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setBusy(true);
            void signIn("preview", {
              email: String(data.get("email") ?? ""),
              passcode: String(data.get("passcode") ?? ""),
              callbackUrl: "/",
            });
          }}
        >
          <div id="notice" role="note">
            Preview link: Google sign-in only works on staging, so sign in here
            as a registered test user with the team passcode.
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Registered test email</span>
            <input name="email" type="email" required autoComplete="email" className="w-full" />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Team passcode</span>
            <input name="passcode" type="password" required className="w-full" />
          </label>
          <button type="submit" className={google ? "secondary w-full" : "w-full"} disabled={disabled}>
            Sign in to preview
          </button>
        </form>
      )}
    </div>
  );
}
