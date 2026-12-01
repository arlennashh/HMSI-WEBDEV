import { NextResponse, type NextRequest } from "next/server";

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateStore = new Map<string, RateBucket>();
const WINDOW_MS = 60_000;
const MAX_BUCKETS = 5000;

const BLOCKED_PATH_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/wp-admin/i,
  /^\/wp-login/i,
  /^\/xmlrpc\.php/i,
  /^\/phpmyadmin/i,
  /^\/phpinfo/i,
  /^\/cgi-bin/i,
];

const BAD_BOT_UA =
  /(sqlmap|nikto|nessus|acunetix|masscan|zgrab|dirbuster|gobuster|wpscan|hydra|nmap)/i;

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

function resolveApiLimit(pathname: string, method: string): number {
  if (pathname.startsWith("/api/auth/login")) return 12;
  if (
    method === "POST" &&
    (pathname.startsWith("/api/aspirasi") ||
      pathname.startsWith("/api/kontak") ||
      pathname.startsWith("/api/proker/register"))
  ) {
    return 15;
  }
  if (pathname.startsWith("/api/upload")) return 25;
  if (pathname.startsWith("/api/presence")) return 60;
  return 120;
}

function checkRateLimit(key: string, maxReq: number): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();

  // Prune old buckets occasionally to keep memory tiny
  if (rateStore.size > MAX_BUCKETS) {
    for (const [k, v] of rateStore.entries()) {
      if (v.resetAt <= now) rateStore.delete(k);
    }
  }

  const existing = rateStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: maxReq - 1, retryAfterSec: 0 };
  }

  if (existing.count >= maxReq) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxReq - existing.count),
    retryAfterSec: 0,
  };
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ua = request.headers.get("user-agent") || "";

  // 1. Block known exploit probes & vulnerability scanners
  if (
    BLOCKED_PATH_PATTERNS.some((re) => re.test(pathname)) ||
    (ua && BAD_BOT_UA.test(ua))
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // 2. API protection: CSRF Origin validation + per-IP Rate Limiting
  if (pathname.startsWith("/api/")) {
    const method = request.method.toUpperCase();

    // Cross-site request forgery check for mutating methods
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const origin = request.headers.get("origin");
      const host = request.headers.get("host");
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host) {
            return NextResponse.json(
              { error: "Cross-origin request ditolak." },
              { status: 403 }
            );
          }
        } catch {
          return NextResponse.json(
            { error: "Origin tidak valid." },
            { status: 403 }
          );
        }
      }
    }

    const ip = getClientIp(request);
    const maxReq = resolveApiLimit(pathname, method);
    const bucketKey = `${ip}:${pathname.split("/").slice(0, 4).join("/")}`;
    const rl = checkRateLimit(bucketKey, maxReq);

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak permintaan dari perangkat ini. Silakan tunggu sebentar lalu coba lagi.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rl.retryAfterSec),
            "X-RateLimit-Limit": String(maxReq),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    const res = NextResponse.next();
    res.headers.set("X-RateLimit-Limit", String(maxReq));
    res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
    return res;
  }

  // 3. Soft page flood protection (max 180 page views / min / IP)
  const ip = getClientIp(request);
  const pageRl = checkRateLimit(`page:${ip}`, 180);
  if (!pageRl.allowed) {
    return new NextResponse(
      "Terlalu banyak permintaan dalam waktu singkat. Coba lagi dalam beberapa detik.",
      {
        status: 429,
        headers: { "Retry-After": String(pageRl.retryAfterSec) },
      }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|images/|uploads/|icon.png|apple-icon.png).*)",
  ],
};
