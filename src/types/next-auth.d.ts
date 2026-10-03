import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/permissions";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      doitChangerMotDePasse: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    versionMotDePasse?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: Role;
    doitChangerMotDePasse?: boolean;
    versionMotDePasse?: number;
  }
}
