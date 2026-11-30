import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "../../../../lib/adminAuth";

export const runtime = "nodejs";

async function isAdmin() {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
  );
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    return NextResponse.json(
      { error: "URL backend belum dikonfigurasi." },
      { status: 503 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(new URL("/api/analytics/ringkasan", baseUrl), {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "Backend gagal mengambil ringkasan analitik." },
        { status: 502 },
      );
    }

    const analytics = await response.json();
    return NextResponse.json({ analytics, backendOnline: true });
  } catch {
    return NextResponse.json(
      { error: "Backend analitik tidak terhubung." },
      { status: 503 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
