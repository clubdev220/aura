import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "MEMBRE";
    } & DefaultSession["user"];
  }

  interface User {
    role: "ADMIN" | "MEMBRE";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: "ADMIN" | "MEMBRE";
  }
}
