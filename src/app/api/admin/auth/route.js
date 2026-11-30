import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyAdminSessionToken,
  verifyConfiguredAdminCredentials,
} from "../../../../lib/adminAuth";

export const runtime = "nodejs";

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  };
}

async function validateBackendCredentials(username, password) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL;
  if (!apiBase) return null;

  const authPath = process.env.ADMIN_BACKEND_AUTH_PATH || "/api/admin/login";
  const endpoint = new URL(authPath, apiBase);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email: username, password }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (response.ok) return true;
    if (response.status === 401 || response.status === 403) return false;
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request) {
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return NextResponse.json(
    { authenticated: verifyAdminSessionToken(token) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const username = String(body?.username || body?.email || "").trim();
  const password = String(body?.password || "");
  if (!username || !password || username.length > 254 || password.length > 1024) {
    return NextResponse.json(
      { error: "Username/email dan password wajib diisi." },
      { status: 400 },
    );
  }

  if (!process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json(
      { error: "Sesi admin belum dikonfigurasi di server." },
      { status: 503 },
    );
  }

  const backendResult = await validateBackendCredentials(username, password);
  const valid =
    backendResult === null
      ? verifyConfiguredAdminCredentials(username, password)
      : backendResult;

  if (!valid) {
    return NextResponse.json(
      { error: "Kredensial tidak valid atau autentikasi backend sedang gagal." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    createAdminSessionToken(),
    cookieOptions(),
  );
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    ...cookieOptions(),
    maxAge: 0,
    expires: new Date(0),
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}