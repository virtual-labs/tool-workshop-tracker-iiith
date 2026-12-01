import type { DefaultSession } from "next-auth";
import type { Role } from "@/server/users";

declare module "next-auth" {
  interface Session {
    user?: {
      id: string;
      email: string;
      name: string | null;
      role: Role;
      instituteId: string | null;
    };
    expires: DefaultSession["expires"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: Role;
    instituteId?: string | null;
    revoked?: boolean;
  }
}
