import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const session = await auth();
  const isMembreArea = request.nextUrl.pathname.startsWith("/membres");

  if (isMembreArea && !session) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  const isAdminArea = request.nextUrl.pathname.startsWith("/membres/administration");
  if (isAdminArea && session?.user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/membres", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/membres/:path*"],
};
