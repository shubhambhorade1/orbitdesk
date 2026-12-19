import { NextResponse, type NextRequest } from "next/server";
import { rateLimitForRequest } from "@/lib/rate-limit";

export function proxy(request: NextRequest) {
  const result = rateLimitForRequest(request, "auth-signin", Number(process.env.RATE_LIMIT_PER_MINUTE) || 20);
  return result.then((limit) => {
    if (!limit.allowed) return new NextResponse("Too many sign-in requests. Please try again shortly.", { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } });
    return NextResponse.next();
  });
}

export const config = { matcher: ["/api/auth/signin/:path*", "/api/auth/callback/:path*"] };
