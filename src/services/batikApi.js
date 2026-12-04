const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const FALLBACK_PRODUCTS = [
  {
    id_produk: 23,
    kode_motif: "MTF-023",
    nama_produk: "Batik Cap Kontemporer Motif Flora dan Sulur",
    nama_motif: "Batik Cap Kontemporer Motif Flora dan Sulur",
    kategori: "Flora & Sulur",
    kategori_motif: "Flora & Sulur",
    jenis_batik: "Batik Cap",
    harga: 60000,
    stok: 50,
    status_stok: "Ready Stock",
    estimasi_hari: 3,
    estimasi_dasar_hari: 3,
    skor_spk: 0.84,
    peringkat_spk: 1,
    rekomendasi_konsumen: "Sangat Direkomendasikan (Top 10)",
    deskripsi:
      "Motif unggulan peringkat #1 SPK SAW — Batik Cap khas Pamekasan kategori Flora & Sulur.",
  },
  {
    id_produk: 32,
    kode_motif: "MTF-032",
    nama_produk: "Batik Kontemporer Motif Flora",
    nama_motif: "Batik Kontemporer Motif Flora",
    kategori: "Flora & Sulur",
    kategori_motif: "Flora & Sulur",
    jenis_batik: "Batik Kontemporer",
    harga: 60000,
    stok: 50,
    status_stok: "Ready Stock",
    estimasi_hari: 6,
    estimasi_dasar_hari: 6,
    skor_spk: 0.76,
    peringkat_spk: 2,
    rekomendasi_konsumen: "Sangat Direkomendasikan (Top 10)",
    deskripsi:
      "Motif unggulan peringkat #2 SPK SAW — Batik Kontemporer khas Pamekasan kategori Flora & Sulur.",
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

function createProxyUrl(path, query = {}) {
  const cleanPath = path.replace(/^\/+/, "");
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return `/api/admin/proxy/${cleanPath}${qs ? `?${qs}` : ""}`;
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
  const { query, useAdminProxy = false, ...fetchOptions } = options;
  const targetUrl = useAdminProxy
    ? createProxyUrl(path, query)
    : createUrl(path, query);

  try {
    response = await fetch(targetUrl, {
      ...fetchOptions,
      cache: fetchOptions.cache || "no-store",
    });
  } catch {
    throw new BatikApiError("Backend API tidak dapat dihubungi.");
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new BatikApiError(
      getErrorMessage(body, response.status),
      response.status,
    );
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
  const nama =
    product.nama_motif ??
    product.nama_produk ??
    product.name ??
    "Motif Batik Safiranaila";
  const kategori =
    product.kategori_motif ??
    product.kategori ??
    product.motif ??
    "Batik Cap Pamekasan";
  const estimasi = Number(
    product.estimasi_dasar_hari ??
    product.c4_estimasi_hari ??
    product.estimasi_hari ??
    product.lead_time ??
    4,
  );
  const jenis = product.jenis_batik ?? "Batik Cap";
  const rekomendasi = product.rekomendasi_konsumen ?? "Pilihan Standar";
  const peringkat = Number(product.peringkat_spk ?? index + 1);
  const skorSpk =
    product.skor_spk !== undefined && product.skor_spk !== null
      ? Number(product.skor_spk)
      : null;

  return {
    id_produk: product.id_produk ?? product.id ?? index + 1,
    kode_motif:
      product.kode_motif ?? `MTF-${String(index + 1).padStart(3, "0")}`,
    nama_produk: nama,
    nama_motif: nama,
    kategori: kategori,
    kategori_motif: kategori,
    jenis_batik: jenis,
    harga: Number(product.harga ?? product.price ?? 60000),
    stok: stock,
    status_stok:
      product.status_stok ?? (stock > 0 ? "Ready Stock" : "Pre-Order"),
    estimasi_hari: estimasi,
    estimasi_dasar_hari: estimasi,
    c1_kualitas: product.c1_kualitas ?? null,
    c2_kerumitan: product.c2_kerumitan ?? null,
    c3_kerapian: product.c3_kerapian ?? null,
    c4_estimasi_hari: product.c4_estimasi_hari ?? estimasi,
    c5_popularitas: product.c5_popularitas ?? null,
    skor_spk: skorSpk,
    peringkat_spk: peringkat,
    rekomendasi_konsumen: rekomendasi,
    deskripsi:
      product.deskripsi ??
      product.description ??
      `${jenis} khas Pamekasan (${kategori}) · Peringkat #${peringkat} SPK SAW.`,
  };
}

// =============================================================================
// ENDPOINT PUBLIK TOKO (LANGSUNG KE FASTAPI)
// =============================================================================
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

export async function fetchAllProducts(filters = { urutkan: "spk" }) {
  try {
    const products = await fetchProducts(filters);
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
  const result = await request(`/api/produk/${encodeURIComponent(idProduk)}`);
  const product = result?.data ?? result?.product ?? result;
  return normalizeProduct(product, 0);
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

export async function fetchWhatsAppGatewayLink(idPesanan) {
  if (!idPesanan) throw new Error("ID pesanan wajib diisi.");
  return request(`/api/whatsapp/${encodeURIComponent(idPesanan)}`);
}

// =============================================================================
// ENDPOINT SENSITIF ADMIN & ANALITIK (LEWAT NEXT.JS SERVER PROXY)
// =============================================================================
export async function fetchCustomers(filters = {}) {
  const result = await request("pelanggan", {
    query: filters,
    useAdminProxy: true,
  });
  return listFromResponse(result, ["pelanggan", "customers"]);
}

export async function fetchOrders(filters = {}) {
  const result = await request("pesanan", {
    query: filters,
    useAdminProxy: true,
  });
  return listFromResponse(result, ["orders", "pesanan"]);
}

export async function fetchOrderById(idPesanan) {
  if (!idPesanan) throw new Error("ID pesanan wajib diisi.");
  return request(`pesanan/${encodeURIComponent(idPesanan)}`, {
    useAdminProxy: true,
  });
}

export async function updateOrderStatus(idPesanan, statusPesanan) {
  if (!idPesanan) throw new Error("ID pesanan wajib diisi.");
  if (
    !["Menunggu DP", "Diproses", "Selesai", "Dibatalkan"].includes(
      statusPesanan,
    )
  ) {
    throw new Error("Status pesanan tidak valid.");
  }
  return request(`pesanan/${encodeURIComponent(idPesanan)}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status_pesanan: statusPesanan }),
    useAdminProxy: true,
  });
}

export async function fetchAnalyticsSummary() {
  return request("analytics/ringkasan", { useAdminProxy: true });
}

export async function fetchSalesFacts(filters = {}) {
  const result = await request("analytics/penjualan", {
    query: filters,
    useAdminProxy: true,
  });
  return listFromResponse(result);
}