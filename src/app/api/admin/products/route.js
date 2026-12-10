import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "../../../../lib/adminAuth";

export const runtime = "nodejs";

const STOCK_STATUSES = new Set(["Ready Stock", "Pre-Order"]);

// Menyiapkan kunci yang sama dengan backend FastAPI
const INTERNAL_KEY = "safiranaila-internal-key-2026";

async function isAdmin() {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
  );
}

function productsUrl(productId) {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return null;
  const path = productId
    ? `/api/produk/${encodeURIComponent(productId)}`
    : "/api/produk";
  return new URL(path, base);
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const endpoint = productsUrl();
  if (!endpoint) {
    return NextResponse.json({ products: [], backendOnline: false });
  }

  try {
    const response = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        "X-Admin-Key": INTERNAL_KEY // Ditambahkan kunci admin
      }
    });

    if (!response.ok) {
      return NextResponse.json({ products: [], backendOnline: false });
    }
    const data = await response.json();
    const products = Array.isArray(data)
      ? data
      : data.data || data.products || [];
    return NextResponse.json({ products, backendOnline: true });
  } catch {
    return NextResponse.json({ products: [], backendOnline: false });
  }
}

export async function POST(request) {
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

  const product = {
    nama_produk: String(body?.nama_produk || "").trim(),
    kategori: String(body?.kategori || "").trim(),
    harga: Number(body?.harga),
    stok: Number(body?.stok),
    status_stok: body?.status_stok,
    estimasi_hari: Number(body?.estimasi_hari),
    deskripsi: String(body?.deskripsi || "").trim(),
  };

  if (
    !product.nama_produk ||
    !product.kategori ||
    !Number.isFinite(product.harga) ||
    product.harga <= 0 ||
    !Number.isInteger(product.stok) ||
    product.stok < 0 ||
    !STOCK_STATUSES.has(product.status_stok) ||
    !Number.isInteger(product.estimasi_hari) ||
    product.estimasi_hari < 1
  ) {
    return NextResponse.json(
      { error: "Data produk tidak valid." },
      { status: 400 },
    );
  }

  const endpoint = productsUrl();
  if (!endpoint) {
    return NextResponse.json({ backendOnline: false }, { status: 503 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": INTERNAL_KEY // Ditambahkan kunci admin
      },
      body: JSON.stringify(product),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Backend belum menerima produk baru." },
        { status: 503 },
      );
    }
    const savedProduct = await response.json().catch(() => product);
    return NextResponse.json({ backendOnline: true, product: savedProduct });
  } catch {
    return NextResponse.json(
      { error: "Backend tidak terhubung; produk hanya tersimpan lokal." },
      { status: 503 },
    );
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

  const productId = String(body?.id_produk || "").trim();
  const stock = Number(body?.stok);

  if (
    !productId ||
    !Number.isInteger(stock) ||
    stock < 0 ||
    !STOCK_STATUSES.has(body?.status_stok)
  ) {
    return NextResponse.json(
      { error: "ID atau stok produk tidak valid." },
      { status: 400 },
    );
  }

  const endpoint = productsUrl(productId);
  if (!endpoint) {
    return NextResponse.json({ backendOnline: false }, { status: 503 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": INTERNAL_KEY // Ditambahkan kunci admin
      },
      body: JSON.stringify({
        stok: stock,
        status_stok: body.status_stok,
      }),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Backend belum menerima pembaruan produk." },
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