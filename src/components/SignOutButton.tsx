"use client";

import { signOut } from "next-auth/react";
import { headerButton } from "./headerButton";

export function SignOutButton() {
  return (
    <button type="button" className={`utility ${headerButton}`} onClick={() => signOut({ callbackUrl: "/signin" })}>
      Sign out
    </button>
  );
}
