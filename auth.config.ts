import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    authorized({ request, auth }) {
      const { pathname, origin } = request.nextUrl;
      const isAdminPath = pathname.startsWith("/admin");
      if (!auth && (isAdminPath || pathname.startsWith("/app/") || pathname.startsWith("/profile"))) {
        const loginUrl = new URL("/login", origin);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return Response.redirect(loginUrl, 307);
      }

      const role = (auth?.user as { platformRole?: string } | undefined)?.platformRole;
      if (isAdminPath && role !== "SUPER_ADMIN") {
        return Response.redirect(new URL("/", origin), 307);
      }

      return true;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        (session.user as { platformRole?: string }).platformRole = token.platformRole as string;
        if (token.name !== undefined) {
          session.user.name = token.name as string | null;
        }
        if (token.picture !== undefined) {
          session.user.image = token.picture as string | null;
        }
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
