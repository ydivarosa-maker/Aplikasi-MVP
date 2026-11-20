const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// Data cadangan otomatis jika server FastAPI lokal sedang mati saat pengujian UI/Screenshot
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

// 1. Health Check Backend (GET /)
export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

// 2. Ambil Semua Produk (GET /api/produk)
export async function fetchAllProducts() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/produk`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error("Gagal mengambil data produk");
    const data = await res.json();

    // Normalisasi struktur field dari database MySQL agar aman di-render
    const list = Array.isArray(data) ? data : data.data || [];
    if (list.length === 0) return { products: FALLBACK_PRODUCTS, isLive: false };

    const normalized = list.map((item, index) => {
      const stok = Number(item.stok ?? item.stock ?? 0);
      return {
        id_produk: item.id_produk ?? item.id ?? index + 1,
        nama_produk: item.nama_produk ?? item.name ?? "Motif Batik E-BATIK",
        kategori: item.kategori ?? item.motif ?? "Batik Cap Pamekasan",
        harga: Number(item.harga ?? item.price ?? 0),
        stok,
        status_stok:
          item.status_stok ?? (stok > 0 ? "Ready Stock" : "Pre-Order"),
        estimasi_hari: Number(
          item.estimasi_hari ?? item.lead_time ?? (stok > 0 ? 1 : 14)
        ),
        deskripsi:
          item.deskripsi ??
          item.description ??
          "Batik cap khas Pamekasan ukuran 2,5 meter dengan motif pilihan.",
      };
    });

    return { products: normalized, isLive: true };
  } catch {
    return { products: FALLBACK_PRODUCTS, isLive: false };
  }
}

// 3. Proses Checkout Pesanan (POST /api/checkout)
export async function submitCheckoutOrder(payload) {
  const res = await fetch(`${API_BASE_URL}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id_pelanggan: Number(payload.id_pelanggan),
      id_produk: Number(payload.id_produk),
      jumlah: Number(payload.jumlah),
      kondisi_cuaca: String(payload.kondisi_cuaca),
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail?.[0]?.msg || "Gagal memproses checkout");
  }

  return await res.json();
}

// 4. Generate Link WhatsApp Gateway (GET /api/whatsapp/{id_pesanan})
export async function fetchWhatsAppGatewayLink(idPesanan) {
  const res = await fetch(`${API_BASE_URL}/api/whatsapp/${idPesanan}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Gagal membuat tautan WhatsApp Gateway");
  }
  return await res.json();
}
