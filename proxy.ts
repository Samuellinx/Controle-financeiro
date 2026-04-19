import { NextResponse } from "next/server";

import { auth } from "@/auth";

const protectedRoutes = [
  "/dashboard",
  "/monthly",
  "/reserve",
  "/expenses",
  "/categories",
  "/wedding",
  "/profile",
];
const authRoutes = ["/login"];

export const proxy = auth((request) => {
  const { nextUrl } = request;
  const isProtectedRoute = protectedRoutes.some((route) =>
    nextUrl.pathname.startsWith(route),
  );
  const isAuthRoute = authRoutes.some((route) => nextUrl.pathname === route);

  if (!request.auth && isProtectedRoute) {
    const loginUrl = new URL("/login", nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", `${nextUrl.pathname}${nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (request.auth && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
