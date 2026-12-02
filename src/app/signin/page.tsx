import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { currentUser } from "@/server/auth";
import { isGoogleConfigured, isPreviewLoginEnabled } from "@/server/env";
import { SignInOptions } from "./SignInOptions";

const errorText: Record<string, string> = {
  AccessDenied:
    "That account isn’t registered for Workshop Tracker. Ask an admin to add your email, then try again.",
  CredentialsSignin:
    "That email isn’t a registered test user, or the passcode is wrong.",
  Unavailable:
    "Sign-in is temporarily unavailable. Please try again in a few minutes.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  if (await currentUser()) redirect("/");
  const { error } = await searchParams;
  const message = error ? (errorText[error] ?? "Sign-in failed. Please try again.") : null;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
        <section className="section">
          <div className="section-head">
            <h1 className="section-title">Sign in</h1>
          </div>
          <div className="section-body space-y-4">
            {message && (
              <div id="error" role="alert">
                {message}
              </div>
            )}
            <SignInOptions google={isGoogleConfigured()} preview={isPreviewLoginEnabled()} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
