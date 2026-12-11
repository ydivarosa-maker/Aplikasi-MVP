const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const MOTIF_CATALOG = [
  ["MTF-001", "Batik Cap Kontemporer Motif Flora dan Fauna"],
  ["MTF-002", "Batik Cap Kontemporer (Modern) Motif Dedaunan"],
  ["MTF-003", "Batik Cap Kontemporer (Modern) Motif Flora"],
  ["MTF-004", "Batik Cap Kontemporer Buketan bunga dan sulur dedaunan"],
  ["MTF-005", "Batik Cap Kontemporer Motif Daun"],
  ["MTF-006", "Batik Cap Kontemporer Motif Daun Gugur"],
  ["MTF-007", "Batik Cap Kontemporer Motif Daun Hijau Tua"],
  ["MTF-008", "Batik Cap Kontemporer Motif Daun Tabur (Flora) cerah"],
  ["MTF-009", "Batik Cap Kontemporer Motif Flora"],
  ["MTF-010", "Batik Cap Kontemporer Motif Flora (Bunga dan Sulur)"],
  ["MTF-011", "Batik Cap Kontemporer Motif Flora (Dedaunan Merambat) Pinggiran Pucuk Rebung (Tumpal)",],
  ["MTF-012", "Batik Cap Kontemporer Motif Flora (Tangkai Daun Bercabang dan Taburan Daun)"],
  ["MTF-013", "Batik Cap Kontemporer Motif Flora (Tumbuhan Merambat & Taburan Daun)",],
  ["MTF-014", "Batik Cap Kontemporer Motif Flora (Tumbuhan Merambat / Sulur Bunga)",],
  ["MTF-015", "Batik Cap Kontemporer Motif Flora (daun menjari/pepaya dan taburan daun oval)",],
  ["MTF-016", "Batik Cap Kontemporer Motif Flora (daun tabur)"],
  ["MTF-017", "Batik Cap Kontemporer Motif Flora (sulur ranting dan dedaunan)"],
  ["MTF-018", "Batik Cap Kontemporer Motif Flora (taburan daun dan isen-isen ukel/pusaran)",],
  [
    "MTF-019",
    "Batik Cap Kontemporer Motif Flora (taburan daun majemuk dan daun tunggal)",
  ],
  [
    "MTF-020",
    "Batik Cap Kontemporer Motif Flora (tangkai daun bercabang dan taburan daun oval kecil)",
  ],
  [
    "MTF-021",
    "Batik Cap Kontemporer Motif Flora (tangkai kuncup bunga/buah dan daun menjari)",
  ],
  ["MTF-022", "Batik Cap Kontemporer Motif Flora Tabur (Bunga Kecil/Bintang)"],
  ["MTF-023", "Batik Cap Kontemporer Motif Flora dan Sulur"],
  [
    "MTF-024",
    "Batik Cap Kontemporer Motif Flora/Daun Kombinasi Tumpal Sulur Bunga",
  ],
  ["MTF-025", "Batik Cap Kontemporer Motif Sulur Bunga"],
  ["MTF-026", "Batik Cap Kontemporer Motif Sulur dan Pita"],
  [
    "MTF-027",
    "Batik Cap Kontemporer Motif Sulur daun dan flora di atas latar warna merah cerah",
  ],
  ["MTF-028", "Batik Cap Kontemporer Motif Tumpal dan Buketan (bunga)"],
  ["MTF-029", "Batik Cap Kontemporer Motif sulur dedaunan (lung-lungan)"],
  ["MTF-030", "Batik Cap Motif kembang rambat (flora) dan tumpal pucuk rebung"],
  ["MTF-031", "Batik Kontemporer Cap Motif Daun Jati (atau Godong Jati)"],
  ["MTF-032", "Batik Kontemporer Motif Flora"],
  ["MTF-033", "Batik Cap Motif Bambu Runcing"],
  ["MTF-034", "Batik Cap Motif Gantungan Suroboyo"],
  ["MTF-035", "Batik Cap Motif Menara Suroboyo"],
  ["MTF-036", "Batik Cap Motif Siola+Bambu Runcing"],
  [
    "MTF-037",
    "Batik Cap Kontemporer Motif Daun Tabur dan Tumpal/pinggiran garis (lereng) sulur",
  ],
  [
    "MTF-038",
    "Batik Cap Kontemporer Motif Kontemporer Geometris (segitiga/tumpal) dan flora (daun dan sulur)",
  ],
  ["MTF-039", "Batik Cap Kontemporer Motif Sekar Jagad / Bunga Sulur"],
  ["MTF-040", "Batik Cap Kontemporer Motif isen-isen dan tumpal"],
  ["MTF-041", "Batik Cap Kontemporer Motif lereng (parang) dan bunga"],
  ["MTF-042", "Batik Sekar Jagad"],
  ["MTF-043", "Batik Cap Kontemporer"],
  ["MTF-044", "Batik Kontemporer (Modern)"],
  ["MTF-045", "Batik Cap Kontemporer Motif Aru"],
  [
    "MTF-046",
    "Batik Cap Kontemporer Motif Alam Laut (ganggang/terumbu karang) dan flora",
  ],
  ["MTF-047", "Batik Cap Kontemporer Motif Udang Bandeng (Khas Sidoarjo)"],
  [
    "MTF-048",
    "Batik Cap Kontemporer Motif tumbuhan rambat (dedaunan) bergaya pesisiran",
  ],
  ["MTF-049", "Batik Kontemporer Pesisiran"],
  [
    "MTF-050",
    "Batik Cap Kontemporer Pesisiran Motif udang dan tumbuhan air (ganggang/rumput laut)",
  ],
  ["MTF-051", "Batik Cap Motif Udang"],
  ["MTF-052", "Batik Cap Motif Udang Bandeng"],
  ["MTF-053", "Batik Pesisir Kontemporer"],
].map(([kode_motif, nama_produk]) => ({
  id_produk: Number(kode_motif.slice(-3)),
  kode_motif,
  nama_produk,
  nama_motif: nama_produk,
  kategori: "Motif Batik",
  harga: null,
  stok: null,
  status_stok: "Data katalog",
  estimasi_hari: null,
  estimasi_dasar_hari: null,
  skor_spk: null,
  peringkat_spk: Number(kode_motif.slice(-3)),
  rekomendasi_konsumen: null,
  deskripsi: "Terdaftar dalam katalog motif batik baku.",
  catalog_only: true,
}));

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
    gambar_url:
      product.gambar_url ??
      product.image_url ??
      product.foto_url ??
      product.image ??
      null,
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