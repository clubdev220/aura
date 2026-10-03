import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "MEMBRE";
      doitChangerMotDePasse: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: "ADMIN" | "MEMBRE";
    versionMotDePasse?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: "ADMIN" | "MEMBRE";
    doitChangerMotDePasse?: boolean;
    versionMotDePasse?: number;
  }
}
