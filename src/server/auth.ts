import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { env, isGoogleConfigured, isPreviewLoginEnabled } from "./env";
import { findActiveUserByEmail, type Role } from "./users";

/*
 * Sign-in rules (ADR 0007)
 *  - Google decides WHO someone is. Our `users` table decides WHETHER they may
 *    enter and WITH WHICH ROLE. An unregistered Google account is refused.
 *  - The role is re-read from the database on every request, so removing or
 *    demoting a user takes effect immediately, not when their session expires.
 *  - PR preview links can't use Google (each has a different address). There,
 *    and only where PREVIEW_LOGIN_PASSWORD is set, a registered test user can
 *    sign in with a shared team passcode instead.
 */

function passcodeMatches(given: string): boolean {
  const expected = Buffer.from(env.previewLoginPassword());
  const actual = Buffer.from(given);
  return expected.length > 0 && expected.length === actual.length && timingSafeEqual(expected, actual);
}

function providers(): NextAuthOptions["providers"] {
  const list: NextAuthOptions["providers"] = [];
  if (isGoogleConfigured()) {
    list.push(
      GoogleProvider({
        clientId: env.googleClientId(),
        clientSecret: env.googleClientSecret(),
        authorization: { params: { prompt: "select_account" } },
      }),
    );
  }
  if (isPreviewLoginEnabled()) {
    list.push(
      CredentialsProvider({
        id: "preview",
        name: "Preview passcode",
        credentials: {
          email: { label: "Registered test email", type: "email" },
          passcode: { label: "Team passcode", type: "password" },
        },
        async authorize(credentials) {
          if (!credentials?.email || !credentials.passcode) return null;
          if (!passcodeMatches(credentials.passcode)) return null;
          const user = await findActiveUserByEmail(credentials.email);
          return user ? { id: user.id, email: user.email, name: user.name } : null;
        },
      }),
    );
  }
  return list;
}

export const authOptions: NextAuthOptions = {
  providers: providers(),
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // one working day
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        // Only accept Google accounts whose email Google has verified.
        const verified = (profile as { email_verified?: boolean } | undefined)?.email_verified;
        if (!user.email || verified === false) return false;
      }
      if (!user.email) return false;
      return (await findActiveUserByEmail(user.email)) !== null;
    },
    async jwt({ token }) {
      if (!token.email) return token;
      const current = await findActiveUserByEmail(token.email);
      if (!current) {
        // Removed since signing in: strip identity so the session is treated as signed out.
        return { revoked: true };
      }
      token.userId = current.id;
      token.role = current.role;
      token.instituteId = current.instituteId;
      token.name = current.name ?? token.name;
      return token;
    },
    async session({ session, token }) {
      if (token.revoked || !token.userId || !token.role) {
        return { ...session, user: undefined };
      }
      session.user = {
        id: token.userId,
        email: token.email ?? "",
        name: token.name ?? null,
        role: token.role,
        instituteId: token.instituteId ?? null,
      };
      return session;
    },
  },
};

/** The signed-in user, or null. Use in server components and route handlers. */
export async function currentUser() {
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}

/** For pages: sends visitors who aren't signed in (or lack the role) away. */
export async function requireUser(role?: Role) {
  const user = await currentUser();
  if (!user) redirect("/signin");
  if (role && user.role !== role) redirect("/");
  return user;
}

/**
 * For server actions and route handlers: returns the user if they have the
 * role, otherwise null. Never trust the UI to have hidden a button.
 */
export async function userWithRole(role: Role) {
  const user = await currentUser();
  return user && user.role === role ? user : null;
}
