import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "../../../../lib/adminAuth";

export const runtime = "nodejs";

const PAYMENT_STATUSES = new Set(["Belum DP", "DP 50% Lunas", "Lunas 100%"]);
const WORK_STATUSES = new Set([
  "Menunggu Konfirmasi",
  "Proses Canting & Pewarnaan",
  "Siap Kirim",
  "Selesai",
  "Dibatalkan",
]);

async function isAdmin() {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
  );
}

function backendUrl(path) {
  const base = process.env.NEXT_PUBLIC_API_URL;
  return base ? new URL(path, base) : null;
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const endpoint = backendUrl("/api/pesanan");
  if (!endpoint) {
    return NextResponse.json({ orders: [], backendOnline: false });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(endpoint, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (response.status === 404 || response.status === 405) {
      return NextResponse.json({ orders: [], backendOnline: false });
    }
    if (!response.ok) {
      return NextResponse.json(
        { error: "Gagal mengambil pesanan dari backend." },
        { status: 502 },
      );
    }
    const data = await response.json();
    const orders = Array.isArray(data) ? data : data.data || data.orders || [];
    return NextResponse.json({ orders, backendOnline: true });
  } catch {
    return NextResponse.json({ orders: [], backendOnline: false });
  } finally {
    clearTimeout(timeout);
  }
}

export async function PATCH(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const orderId = String(body?.id_pesanan || "").trim();
  const { status_pembayaran: paymentStatus, status_pengerjaan: workStatus } =
    body || {};
  if (
    !orderId ||
    !PAYMENT_STATUSES.has(paymentStatus) ||
    !WORK_STATUSES.has(workStatus)
  ) {
    return NextResponse.json(
      { error: "Status atau ID pesanan tidak valid." },
      { status: 400 },
    );
  }

  const endpoint = backendUrl(
    `/api/pesanan/${encodeURIComponent(orderId)}/status`,
  );
  if (!endpoint) {
    return NextResponse.json({ backendOnline: false }, { status: 503 });
  }

  const backendStatus =
    workStatus === "Dibatalkan"
      ? "Dibatalkan"
      : workStatus === "Selesai"
        ? "Selesai"
        : paymentStatus === "Belum DP" &&
            workStatus === "Menunggu Konfirmasi"
          ? "Menunggu DP"
          : "Diproses";

  try {
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status_pesanan: backendStatus }),
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "Backend belum menerima pembaruan status pesanan." },
        { status: 503 },
      );
    }
    return NextResponse.json({ backendOnline: true });
  } catch {
    return NextResponse.json(
      { error: "Backend tidak terhubung; perubahan hanya tersimpan lokal." },
      { status: 503 },
    );
  }
}