const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const FALLBACK_PRODUCTS = [
  {
    id_produk: 1,
    nama_produk: "Megamendung ATBM Sogan",
    kategori: "Batik Cap Klasik",
    harga: 1750000,
    stok: 0,
    status_stok: "Pre-Order",
    estimasi_hari: 14,
    deskripsi:
      "Batik cap Pamekasan berbahan katun 2,5 meter dengan motif sogan khas Madura.",
  },
  {
    id_produk: 2,
    nama_produk: "Truntum Sutra Halus",
    kategori: "Batik Cap Premium",
    harga: 1200000,
    stok: 4,
    status_stok: "Ready Stock",
    estimasi_hari: 1,
    deskripsi:
      "Batik cap Pamekasan siap kirim, cocok untuk busana adat, acara keluarga, dan acara resmi.",
  },
  {
    id_produk: 3,
    nama_produk: "Sekar Jagad Katun Primisima",
    kategori: "Batik Cap Sekar Jagad",
    harga: 650000,
    stok: 7,
    status_stok: "Ready Stock",
    estimasi_hari: 1,
    deskripsi:
      "Batik cap motif Sekar Jagad dengan warna sogan khas Madura, siap langsung dikirim.",
  },
  {
    id_produk: 4,
    nama_produk: "Parang Rusak Barong Kustom",
    kategori: "Batik Cap Eksklusif",
    harga: 2100000,
    stok: 0,
    status_stok: "Pre-Order",
    estimasi_hari: 18,
    deskripsi:
      "Batik cap Pamekasan dengan motif pilihan, dibuat sesuai pesanan (ukuran kain 2,5 meter).",
  },
];

export class BatikApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "BatikApiError";
    this.status = status;
  }
}

function createUrl(path, query = {}) {
  const url = new URL(path, `${API_BASE_URL.replace(/\/+$/, "")}/`);
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });
  return url;
}

function getErrorMessage(body, status) {
  const detail = body?.detail;
  if (Array.isArray(detail)) {
    const messages = detail.map((item) => item?.msg).filter(Boolean);
    if (messages.length) return messages.join("; ");
  }
  if (typeof detail === "string") return detail;
  if (typeof body?.message === "string") return body.message;
  return `Permintaan API gagal (HTTP ${status}).`;
}

async function request(path, options = {}) {
  let response;
  const { query, ...fetchOptions } = options;
  try {
    response = await fetch(createUrl(path, query), {
      ...fetchOptions,
      cache: fetchOptions.cache || "no-store",
    });
  } catch {
    throw new BatikApiError("Backend API tidak dapat dihubungi.");
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new BatikApiError(getErrorMessage(body, response.status), response.status);
  }
  return body;
}

function listFromResponse(body, keys = []) {
  if (Array.isArray(body)) return body;
  for (const key of ["data", ...keys]) {
    if (Array.isArray(body?.[key])) return body[key];
  }
  return [];
}

function normalizeProduct(product, index) {
  const stock = Number(product.stok ?? product.stock ?? 0);
  return {
    id_produk: product.id_produk ?? product.id ?? index + 1,
    nama_produk: product.nama_produk ?? product.name ?? "Motif Batik e-Batik",
    kategori: product.kategori ?? product.motif ?? "Batik Cap Pamekasan",
    harga: Number(product.harga ?? product.price ?? 0),
    stok: stock,
    status_stok:
      product.status_stok ?? (stock > 0 ? "Ready Stock" : "Pre-Order"),
    estimasi_hari: Number(
      product.estimasi_hari ?? product.lead_time ?? (stock > 0 ? 1 : 14),
    ),
    deskripsi:
      product.deskripsi ??
      product.description ??
      "Batik cap khas Pamekasan ukuran 2,5 meter dengan motif pilihan.",
  };
}

export async function checkBackendHealth() {
  try {
    await request("/");
    return true;
  } catch {
    return false;
  }
}

export async function fetchProducts(filters = {}) {
  const result = await request("/api/produk", { query: filters });
  return listFromResponse(result, ["products"]).map(normalizeProduct);
}

export async function fetchAllProducts() {
  try {
    const products = await fetchProducts();
    return {
      products: products.length ? products : FALLBACK_PRODUCTS,
      isLive: products.length > 0,
    };
  } catch (error) {
    return {
      products: FALLBACK_PRODUCTS,
      isLive: false,
      error: error.message,
    };
  }
}

export async function fetchProductById(idProduk) {
  if (!idProduk) throw new Error("ID produk wajib diisi.");
  const result = await request(
    `/api/produk/${encodeURIComponent(idProduk)}`,
  );
  const product = result?.data ?? result?.product ?? result;
  return normalizeProduct(product, 0);
}

export async function fetchCustomers(filters = {}) {
  const result = await request("/api/pelanggan", { query: filters });
  return listFromResponse(result, ["pelanggan", "customers"]);
}

export async function createCustomer(payload) {
  return request("/api/pelanggan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nama_pelanggan: String(payload.nama_pelanggan || "").trim(),
      jenis_pembeli: payload.jenis_pembeli || "B2C",
      no_wa: payload.no_wa || null,
      alamat: payload.alamat || null,
    }),
  });
}

export async function submitCheckoutOrder(payload) {
  const idPelanggan = Number(payload.id_pelanggan);
  const items = payload.items?.map((item) => ({
    id_produk: Number(item.id_produk),
    jumlah: Number(item.jumlah),
  }));
  if (!Number.isInteger(idPelanggan) || idPelanggan <= 0) {
    throw new Error("ID pelanggan dari backend tidak valid.");
  }
  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.some(
      (item) =>
        !Number.isInteger(item.id_produk) ||
        item.id_produk <= 0 ||
        !Number.isInteger(item.jumlah) ||
        item.jumlah <= 0,
    )
  ) {
    throw new Error("Minimal satu produk dan jumlah yang valid diperlukan.");
  }
  if (!["cerah", "hujan"].includes(payload.kondisi_cuaca)) {
    throw new Error("Kondisi cuaca harus cerah atau hujan.");
  }

  return request("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id_pelanggan: idPelanggan,
      kondisi_cuaca: payload.kondisi_cuaca,
      catatan: payload.catatan || null,
      items,
    }),
  });
}

export async function fetchOrders(filters = {}) {
  const result = await request("/api/pesanan", { query: filters });
  return listFromResponse(result, ["orders", "pesanan"]);
}

export async function fetchOrderById(idPesanan) {
  if (!idPesanan) throw new Error("ID pesanan wajib diisi.");
  return request(`/api/pesanan/${encodeURIComponent(idPesanan)}`);
}

export async function updateOrderStatus(idPesanan, statusPesanan) {
  if (!idPesanan) throw new Error("ID pesanan wajib diisi.");
  if (!["Menunggu DP", "Diproses", "Selesai", "Dibatalkan"].includes(statusPesanan)) {
    throw new Error("Status pesanan tidak valid.");
  }
  return request(
    `/api/pesanan/${encodeURIComponent(idPesanan)}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status_pesanan: statusPesanan }),
    },
  );
}

export async function fetchWhatsAppGatewayLink(idPesanan) {
  if (!idPesanan) throw new Error("ID pesanan wajib diisi.");
  return request(`/api/whatsapp/${encodeURIComponent(idPesanan)}`);
}
