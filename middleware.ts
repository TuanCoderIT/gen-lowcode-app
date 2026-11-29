import { auth } from "@/server/security/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  // 1. Bảo vệ khu vực Super Admin /admin/:path*
  if (pathname.startsWith("/admin")) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/login", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    const role = (req.auth?.user as { platformRole?: string })?.platformRole;
    if (role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/", req.nextUrl.origin));
    }
  }

  // 2. Bảo vệ khu vực ứng dụng và hồ sơ cá nhân
  if (pathname.startsWith("/app/") || pathname.startsWith("/profile")) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/login", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin", "/admin/:path*", "/app/:path*", "/profile", "/profile/:path*"],
};

