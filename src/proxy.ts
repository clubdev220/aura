import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { peutAcceder } from "@/lib/permissions";

export async function proxy(request: NextRequest) {
  const session = await auth();
  const isMembreArea = request.nextUrl.pathname.startsWith("/membres");

  if (isMembreArea && !session) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // Mot de passe temporaire : seule la page « Mon compte » est accessible tant qu'il n'est pas remplacé.
  if (isMembreArea && session?.user.doitChangerMotDePasse && request.nextUrl.pathname !== "/membres/compte") {
    return NextResponse.redirect(new URL("/membres/compte", request.url));
  }

  const isAdminArea = request.nextUrl.pathname.startsWith("/membres/administration");
  if (isAdminArea && !peutAcceder(session?.user.role, request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/membres", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/membres/:path*"],
};
