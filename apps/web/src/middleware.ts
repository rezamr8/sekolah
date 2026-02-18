import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import axios from "axios";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Exclude public paths
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/static") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // 2. Check Session via Backend API (Server-side check)
  // Better Auth stores session in cookie named "better-auth.session_token"
  const sessionToken = request.cookies.get("better-auth.session_token")?.value;
  
  // Define public routes
  const isLoginPage = pathname === "/login";

  if (!sessionToken) {
    // If no token and trying to access protected route -> redirect to login
    if (!isLoginPage) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  } else {
    // If token exists, verify it with backend (optional but recommended for security)
    try {
      // For performance, we might skip verification on every request and trust cookie presence
      // But for critical apps, verify:
      // const isValid = await verifySession(sessionToken);
      // if (!isValid) throw new Error("Invalid session");
      
      // If logged in and trying to access login -> redirect to dashboard
      if (isLoginPage) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    } catch (e) {
      // If verification fails, clear cookie and redirect to login (client side logic needed for clearing cookie)
      // For middleware, we just redirect
      if (!isLoginPage) {
        return NextResponse.redirect(new URL("/login", request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
