import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

const ROLE_DASHBOARDS: Record<string, string> = {
  ADMIN:      "/admin/dashboard",
  CLIENT:     "/client/dashboard",
  AGENT:      "/agent/dashboard",
  DRIVER:     "/driver/dashboard",
  SECRETAIRE: "/secretaire/dashboard",
  CONTROLEUR: "/controleur/dashboard",
};

const PROTECTED_ROUTES: Array<{ prefix: string; roles: string[] }> = [
  { prefix: "/admin",      roles: ["ADMIN"] },
  { prefix: "/client",     roles: ["CLIENT"] },
  { prefix: "/agent",      roles: ["AGENT"] },
  { prefix: "/driver",     roles: ["DRIVER"] },
  { prefix: "/secretaire", roles: ["SECRETAIRE"] },
  { prefix: "/controleur", roles: ["CONTROLEUR"] },
];

export default auth((req) => {
  const session = req.auth;
  const { pathname, origin } = req.nextUrl;

  // Protect role-specific routes
  for (const { prefix, roles } of PROTECTED_ROUTES) {
    if (pathname.startsWith(prefix)) {
      if (!session?.user) {
        const url = new URL("/auth/signin", origin);
        url.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(url);
      }
      const role = session.user.role as string;
      if (!roles.includes(role)) {
        const dash = ROLE_DASHBOARDS[role] ?? "/";
        return NextResponse.redirect(new URL(dash, origin));
      }
      return NextResponse.next();
    }
  }

  // Redirect authenticated users away from auth pages
  if (pathname.startsWith("/auth/") && session?.user) {
    const role = session.user.role as string;
    return NextResponse.redirect(new URL(ROLE_DASHBOARDS[role] ?? "/", origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
