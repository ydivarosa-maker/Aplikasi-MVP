"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FALLBACK_PRODUCTS,
  checkBackendHealth,
  fetchAnalyticsSummary,
  fetchOrders,
  fetchProducts,
  updateOrderStatus,
} from "../../services/batikApi";
import {
  readLocalOrders,
  readLocalProducts,
  saveLocalOrder,
  saveLocalProducts,
  updateLocalOrder,
} from "../../lib/localStore";

const PAYMENT_STATUSES = ["Belum DP", "DP 50% Lunas", "Lunas 100%"];
const WORK_STATUSES = [
  "Menunggu Konfirmasi",
  "Proses Canting & Pewarnaan",
  "Siap Kirim",
  "Selesai",
  "Dibatalkan",
];
const money = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

function normalizeProduct(product, index = 0) {
  const stock = Number(product.stok ?? product.stock ?? 0);
  const nama =
    product.nama_motif ?? product.nama_produk ?? product.name ?? "Motif Batik";
  const kategori =
    product.kategori_motif ??
    product.kategori ??
    product.motif ??
    "Batik Cap Pamekasan";
  return {
    ...product,
    id_produk: product.id_produk ?? product.id ?? `produk-${index + 1}`,
    kode_motif: product.kode_motif ?? "",
    nama_produk: nama,
    kategori: kategori,
    harga: Number(product.harga ?? product.price ?? 60000),
    stok: stock,
    status_stok:
      product.status_stok ?? (stock > 0 ? "Ready Stock" : "Pre-Order"),
    estimasi_hari: Number(
      product.estimasi_dasar_hari ??
      product.estimasi_hari ??
      product.lead_time ??
      4,
    ),
    skor_spk: product.skor_spk != null ? Number(product.skor_spk) : null,
    peringkat_spk: product.peringkat_spk ?? null,
    rekomendasi_konsumen: product.rekomendasi_konsumen ?? "",
    deskripsi: product.deskripsi ?? product.description ?? "",
  };
}

function normalizeOrder(order, index = 0) {
  const rawItems =
    order.items ??
    order.detail_pesanan ??
    order.items_pesanan ??
    order.rincian ??
    [];
  const items = Array.isArray(rawItems) ? rawItems : [];
  const firstItem = items[0] || {};
  const product =
    order.produk ||
    order.product ||
    firstItem.produk ||
    firstItem.product ||
    firstItem;
  const itemsQuantity = items.length
    ? items.reduce(
      (total, item) => total + Number(item.jumlah ?? item.quantity ?? 0),
      0,
    )
    : null;
  const quantity = Number(
    order.total_potong ?? order.jumlah ?? order.quantity ?? itemsQuantity ?? 1,
  );
  const unitPrice = Number(
    order.harga_satuan ??
    order.harga ??
    firstItem.harga_satuan ??
    product.harga ??
    product.price ??
    60000,
  );
  const backendStatus = order.status_pesanan;
  const itemNames = items
    .map(
      (item) =>
        item.nama_motif ??
        item.nama_produk ??
        item.produk?.nama_produk ??
        item.product?.name,
    )
    .filter(Boolean);
  const totalHarga = Number(
    order.total_harga ?? order.total ?? order.amount ?? unitPrice * quantity,
  );
  const paymentStatus =
    order.status_pembayaran ??
    (backendStatus === "Diproses"
      ? "DP 50% Lunas"
      : backendStatus === "Selesai"
        ? "Lunas 100%"
        : "Belum DP");
  const workStatus =
    order.status_pengerjaan ??
    (backendStatus === "Diproses"
      ? "Proses Canting & Pewarnaan"
      : backendStatus === "Selesai"
        ? "Selesai"
        : backendStatus === "Dibatalkan"
          ? "Dibatalkan"
          : "Menunggu Konfirmasi");

  return {
    ...order,
    id_pesanan: order.id_pesanan ?? order.id ?? `pesanan-${index + 1}`,
    kode_order: order.kode_order ?? `#${order.id_pesanan ?? order.id ?? index + 1}`,
    id_pelanggan:
      order.kode_pelanggan ?? order.id_pelanggan ?? order.customer_id ?? "-",
    nama_pelanggan:
      order.nama_pelanggan ?? order.customer_name ?? order.nama ?? "Pelanggan",
    whatsapp:
      order.whatsapp ??
      order.nomor_whatsapp ??
      order.no_whatsapp ??
      order.no_wa ??
      "",
    alamat:
      order.alamat ??
      order.alamat_pengiriman ??
      order.address ??
      order.catatan ??
      "",
    nama_produk:
      order.nama_produk ??
      (itemNames.length ? itemNames.join(", ") : null) ??
      product.nama_motif ??
      product.nama_produk ??
      `Order ${order.jenis_pembeli || "Batik"} (${quantity} potong)`,
    jumlah: quantity,
    harga_satuan: unitPrice,
    total_harga: totalHarga,
    nominal_dp: Number(
      order.wajib_dp ??
      order.nominal_dp ??
      order.dp_50 ??
      order.total_dp ??
      Math.round(totalHarga * 0.5),
    ),
    estimasi_hari: Number(
      order.estimasi_selesai_hari ?? order.estimasi_hari ?? 4,
    ),
    status_pesanan: backendStatus ?? "Menunggu DP",
    status_pembayaran: paymentStatus,
    status_pengerjaan: workStatus,
    dibuat_pada:
      order.tanggal_pesan ??
      order.dibuat_pada ??
      order.created_at ??
      order.tanggal_pesanan ??
      new Date().toISOString(),
  };
}

function mapToBackendStatus(paymentStatus, workStatus) {
  if (workStatus === "Dibatalkan") return "Dibatalkan";
  if (workStatus === "Selesai" || paymentStatus === "Lunas 100%") {
    return "Selesai";
  }
  if (
    paymentStatus === "DP 50% Lunas" ||
    workStatus === "Proses Canting & Pewarnaan" ||
    workStatus === "Siap Kirim"
  ) {
    return "Diproses";
  }
  return "Menunggu DP";
}

function mergeById(...lists) {
  const merged = new Map();
  lists.flat().forEach((item, index) => {
    const key = String(item.id_produk ?? item.id_pesanan ?? item.id);
    merged.set(key || `item-${index}`, item);
  });
  return [...merged.values()];
}

function formatBulanLabel(ym) {
  const [year, month] = String(ym || "").split("-");
  if (!year || !month) return ym;
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
}

function SalesReport({ orders, monthlyTrend }) {
  const data =
    Array.isArray(monthlyTrend) && monthlyTrend.length > 0
      ? monthlyTrend.slice(-6).map((row) => ({
        key: row.bulan,
        label: formatBulanLabel(row.bulan),
        total: Number(row.total_omzet_rp || 0),
        potong: Number(row.total_potong || 0),
      }))
      : (() => {
        const months = [];
        const now = new Date();
        for (let offset = 4; offset >= 0; offset -= 1) {
          const date = new Date(
            now.getFullYear(),
            now.getMonth() - offset,
            1,
          );
          months.push({
            key: `${date.getFullYear()}-${date.getMonth()}`,
            label: date.toLocaleDateString("id-ID", { month: "short" }),
            total: 0,
            potong: 0,
          });
        }
        orders.forEach((order) => {
          if (order.status_pembayaran === "Belum DP") return;
          const date = new Date(order.dibuat_pada);
          if (Number.isNaN(date.getTime())) return;
          const month = months.find(
            (item) => item.key === `${date.getFullYear()}-${date.getMonth()}`,
          );
          if (month) {
            month.total +=
              order.status_pembayaran === "Lunas 100%"
                ? order.total_harga
                : order.nominal_dp;
          }
        });
        return months;
      })();

  const maximum = Math.max(1, ...data.map((item) => item.total));

  return (
    <section className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
            Laporan Analitik BI
          </p>
          <h2 className="mt-1 text-xl font-extrabold">Tren Omzet Bulanan</h2>
        </div>
        <span className="text-xs text-[#7A4F2E]">
          {monthlyTrend?.length ? "Data live MySQL" : "Data lokal"}
        </span>
      </div>
      <div
        className="mt-5 grid h-44 items-end gap-3 border-b border-[#EAD6BE] px-2"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))`,
        }}
      >
        {data.map((item) => (
          <div
            key={item.key}
            className="flex h-full flex-col items-center justify-end gap-2"
          >
            <span className="max-w-full truncate text-[10px] text-[#7A4F2E]">
              {item.total ? money(item.total) : "—"}
            </span>
            <div
              title={`${item.label}: ${money(item.total)} (${item.potong} potong)`}
              className="w-full max-w-12 rounded-t-lg bg-[#A67C52] transition-all"
              style={{
                height: `${Math.max(6, (item.total / maximum) * 100)}%`,
              }}
            />
            <span className="text-xs font-semibold">{item.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-[#7A4F2E]">
        Menampilkan total omzet penjualan non-batal dari database batikplan_db.
      </p>
    </section>
  );
}

export default function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [productSearch, setProductSearch] = useState("");
  const [newProduct, setNewProduct] = useState({
    nama_produk: "",
    kategori: "",
    harga: "60000",
    stok: "50",
    status_stok: "Ready Stock",
    estimasi_hari: "4",
    deskripsi: "",
  });

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    const localOrders = readLocalOrders().map(normalizeOrder);
    const localProducts = readLocalProducts().map(normalizeProduct);

    try {
      const online = await checkBackendHealth();
      setBackendOnline(online);

      if (!online) {
        setOrders(localOrders);
        setProducts(
          mergeById(
            FALLBACK_PRODUCTS.map(normalizeProduct),
            localProducts,
          ).map(normalizeProduct),
        );
        setNotice("Backend FastAPI sedang offline. Menampilkan data lokal.");
        return;
      }

      const [backendProducts, backendOrders, summaryRes] = await Promise.all([
        fetchProducts({ urutkan: "spk" }),
        fetchOrders({ limit: 100 }),
        fetchAnalyticsSummary().catch(() => null),
      ]);

      const normalizedBackendOrders = backendOrders.map(normalizeOrder);
      const normalizedBackendProducts = backendProducts.map(normalizeProduct);

      // Gabungkan order lokal (yang belum tersimpan ke backend) dengan order live MySQL
      const localOnlyOrders = localOrders.filter(
        (lo) =>
          !normalizedBackendOrders.some(
            (bo) => String(bo.id_pesanan) === String(lo.id_pesanan),
          ),
      );
      setOrders(
        [...normalizedBackendOrders, ...localOnlyOrders].sort(
          (left, right) =>
            new Date(right.dibuat_pada) - new Date(left.dibuat_pada),
        ),
      );
      setProducts(normalizedBackendProducts);
      if (summaryRes?.status === "success") {
        setAnalytics(summaryRes);
      }
      setNotice("");
    } catch (error) {
      setBackendOnline(false);
      setOrders(localOrders);
      setProducts(
        mergeById(
          FALLBACK_PRODUCTS.map(normalizeProduct),
          localProducts,
        ).map(normalizeProduct),
      );
      setNotice(
        `Gagal memuat data backend (${error.message}). Menampilkan data lokal.`,
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const pendingDp = orders.filter(
    (order) => order.status_pesanan === "Menunggu DP",
  ).length;
  const inProduction = orders.filter(
    (order) => order.status_pesanan === "Diproses",
  ).length;
  const totalOmzetDisplay =
    analytics?.kpi?.total_omzet_rp ??
    orders.reduce((total, order) => {
      if (order.status_pesanan === "Dibatalkan") return total;
      return total + order.total_harga;
    }, 0);
  const totalOrderDisplay = analytics?.kpi?.total_order ?? orders.length;

  function persistProducts(nextProducts) {
    saveLocalProducts(nextProducts);
    setProducts(nextProducts);
  }

  async function saveOrderStatuses(order, changes) {
    const nextPayment = changes.status_pembayaran ?? order.status_pembayaran;
    let nextWork = changes.status_pengerjaan ?? order.status_pengerjaan;

    // Jika dibatalkan, paksa juga status pembayaran untuk menghindari konflik saat dimuat ulang
    if (nextWork === "Dibatalkan") {
      changes.status_pembayaran = "Belum DP";
    }

    const finalPayment = changes.status_pembayaran ?? nextPayment;
    const nextBackendStatus = mapToBackendStatus(finalPayment, nextWork);

    const updatedOrder = {
      ...order,
      ...changes,
      status_pesanan: nextBackendStatus,
    };

    const nextOrders = updateLocalOrder(order.id_pesanan, updatedOrder);
    if (
      !nextOrders.some(
        (item) => String(item.id_pesanan) === String(order.id_pesanan),
      )
    ) {
      saveLocalOrder(updatedOrder);
    }
    setOrders((prev) =>
      prev.map((item) =>
        String(item.id_pesanan) === String(order.id_pesanan)
          ? updatedOrder
          : item,
      ),
    );

    const numericId = Number(order.id_pesanan);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setNotice("Status order lokal diperbarui di perangkat ini.");
      return;
    }

    try {
      await updateOrderStatus(numericId, nextBackendStatus);
      setNotice(
        `Status pesanan ${order.kode_order} diperbarui ke "${nextBackendStatus}" di database MySQL.`,
      );
      const summaryRes = await fetchAnalyticsSummary().catch(() => null);
      if (summaryRes?.status === "success") setAnalytics(summaryRes);
    } catch (error) {
      setNotice(
        `Status tersimpan lokal, gagal sinkron ke MySQL: ${error.message}`,
      );
    }
  }

  function addProduct(event) {
    event.preventDefault();
    const product = normalizeProduct({
      ...newProduct,
      id_produk: `LOCAL-${Date.now()}`,
      harga: Number(newProduct.harga),
      stok: Number(newProduct.stok),
      estimasi_hari: Number(newProduct.estimasi_hari),
    });
    if (
      !product.nama_produk ||
      !product.kategori ||
      product.harga <= 0 ||
      product.stok < 0
    ) {
      setNotice("Lengkapi nama, kategori, harga, dan stok produk dengan benar.");
      return;
    }
    persistProducts([product, ...products]);
    setNewProduct({
      nama_produk: "",
      kategori: "",
      harga: "60000",
      stok: "50",
      status_stok: "Ready Stock",
      estimasi_hari: "4",
      deskripsi: "",
    });
    setNotice(
      "Motif baru ditambahkan sementara di browser (endpoint POST produk MySQL opsional).",
    );
  }

  function updateProduct(product, changes) {
    const updated = normalizeProduct({ ...product, ...changes });
    const nextProducts = products.map((item) =>
      String(item.id_produk) === String(product.id_produk) ? updated : item,
    );
    persistProducts(nextProducts);
    setNotice("Perubahan stok/status diperbarui di tampilan lokal.");
  }

  async function logout() {
    try {
      const response = await fetch("/api/admin/auth", { method: "DELETE" });
      if (!response.ok) throw new Error("Logout gagal.");
      window.location.assign("/admin");
    } catch {
      setNotice("Logout gagal. Periksa koneksi, lalu coba kembali.");
    }
  }

  function customerWhatsApp(order) {
    const digits = String(order.whatsapp || "").replace(/\D/g, "");
    const phone = digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits.startsWith("62")
        ? digits
        : `62${digits}`;
    const text = encodeURIComponent(
      `Halo ${order.nama_pelanggan}, kami dari Safiranaila Batik mengonfirmasi pesanan ${order.kode_order}.`,
    );
    return `https://api.whatsapp.com/send?phone=${phone}&text=${text}`;
  }

  const visibleProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.nama_produk || "").toLowerCase().includes(q) ||
      String(p.kode_motif || "").toLowerCase().includes(q) ||
      String(p.kategori || "").toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-[#FAF6F0] px-4 py-6 text-[#3B2312] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#3B2312] px-5 py-4 text-white shadow-lg">
          <div>
            <a
              href="/"
              className="text-xs font-semibold text-[#EAD6BE] hover:underline"
            >
              ← Kembali ke Toko Safiranaila Batik
            </a>
            <h1 className="mt-1 text-2xl font-black">Dashboard Pengelola</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs">
              {backendOnline
                ? `MySQL Live (${products.length} Motif)`
                : "Mode lokal"}
            </span>
            <a
              href="/dasbor"
              className="rounded-xl border border-[#EAD6BE]/40 px-3 py-2 text-xs font-bold text-[#EAD6BE] transition hover:bg-[#5C3A21]"
            >
              Dasbor BI
            </a>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-[#A67C52] px-4 py-2 text-sm font-bold transition hover:bg-[#5C3A21]"
            >
              Logout
            </button>
          </div>
        </header>

        {notice && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-[#EAD6BE] bg-white px-4 py-3 text-sm text-[#5C3A21]"
          >
            {notice}
          </p>
        )}

        <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Pesanan Aktif", totalOrderDisplay],
            ["Menunggu DP 50%", pendingDp],
            ["Dalam Produksi", inProduction],
            ["Total Omzet", money(totalOmzetDisplay)],
          ].map(([label, value]) => (
            <article
              key={label}
              className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-[#8E653E]">
                {label}
              </p>
              <p className="mt-3 text-2xl font-black">{value}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <SalesReport
            orders={orders}
            monthlyTrend={analytics?.tren_bulanan}
          />
          <section className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
              Rekomendasi SPK SAW
            </p>
            <h2 className="mt-1 text-xl font-extrabold">
              Top 5 Motif Prioritas
            </h2>
            {analytics?.top_5_rekomendasi_spk?.length ? (
              <ul className="mt-3 divide-y divide-[#F5EBE0] text-xs">
                {analytics.top_5_rekomendasi_spk.map((item) => (
                  <li
                    key={item.id_produk}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#3B2312]">
                        #{item.peringkat_spk} [{item.kode_motif}]{" "}
                        {item.nama_motif}
                      </p>
                      <p className="text-[#7A4F2E]">
                        {item.kategori_motif} · Terjual{" "}
                        {item.total_potong_terjual} ptg
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#FAF6F0] px-2.5 py-1 font-bold text-[#8E653E]">
                      {Number(item.skor_spk).toFixed(3)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-[#7A4F2E]">
                {isLoading
                  ? "Memuat data SPK dari MySQL..."
                  : "Nyalakan server FastAPI untuk melihat peringkat Top 5 SPK SAW."}
              </p>
            )}
          </section>
        </section>

        <section className="mt-6 rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
                Persediaan ({visibleProducts.length} / {products.length} Motif)
              </p>
              <h2 className="mt-1 text-xl font-extrabold">
                Manajemen Produk & Stok
              </h2>
            </div>
            <input
              type="search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Cari kode / nama motif..."
              className="rounded-lg border border-[#EAD6BE] bg-[#FAF6F0] px-3 py-1.5 text-xs"
            />
          </div>

          <form
            onSubmit={addProduct}
            className="mt-5 grid gap-3 rounded-xl bg-[#FAF6F0] p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              required
              aria-label="Nama motif"
              placeholder="Nama motif batik"
              value={newProduct.nama_produk}
              onChange={(event) =>
                setNewProduct({
                  ...newProduct,
                  nama_produk: event.target.value,
                })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
            />
            <input
              required
              aria-label="Kategori motif"
              placeholder="Kategori"
              value={newProduct.kategori}
              onChange={(event) =>
                setNewProduct({ ...newProduct, kategori: event.target.value })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
            />
            <input
              required
              min="1"
              type="number"
              aria-label="Harga produk"
              placeholder="Harga (Rp)"
              value={newProduct.harga}
              onChange={(event) =>
                setNewProduct({ ...newProduct, harga: event.target.value })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
            />
            <input
              min="0"
              type="number"
              aria-label="Jumlah stok"
              placeholder="Stok kain"
              value={newProduct.stok}
              onChange={(event) =>
                setNewProduct({ ...newProduct, stok: event.target.value })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
            />
            <select
              aria-label="Status stok produk baru"
              value={newProduct.status_stok}
              onChange={(event) =>
                setNewProduct({
                  ...newProduct,
                  status_stok: event.target.value,
                })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
            >
              <option>Ready Stock</option>
              <option>Pre-Order</option>
            </select>
            <input
              min="1"
              type="number"
              aria-label="Estimasi hari pengerjaan"
              placeholder="Estimasi hari"
              value={newProduct.estimasi_hari}
              onChange={(event) =>
                setNewProduct({
                  ...newProduct,
                  estimasi_hari: event.target.value,
                })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
            />
            <input
              aria-label="Deskripsi produk"
              placeholder="Deskripsi singkat (opsional)"
              value={newProduct.deskripsi}
              onChange={(event) =>
                setNewProduct({ ...newProduct, deskripsi: event.target.value })
              }
              className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#A67C52] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#8E653E]"
            >
              + Tambah Motif
            </button>
          </form>

          <div className="mt-4 max-h-[28rem] divide-y divide-[#F5EBE0] overflow-y-auto pr-1">
            {visibleProducts.map((product) => (
              <article
                key={product.id_produk}
                className="grid gap-3 py-3 sm:grid-cols-[1fr_auto_auto] sm:items-center"
              >
                <div>
                  <h3 className="font-bold">
                    {product.kode_motif ? `[${product.kode_motif}] ` : ""}
                    {product.nama_produk}
                  </h3>
                  <p className="text-xs text-[#7A4F2E]">
                    {product.kategori} · {money(product.harga)} · Estimasi{" "}
                    {product.estimasi_hari} hari
                    {product.peringkat_spk
                      ? ` · SPK #${product.peringkat_spk} (${product.skor_spk?.toFixed(3)})`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Kurangi stok ${product.nama_produk}`}
                    onClick={() =>
                      updateProduct(product, {
                        stok: Math.max(0, product.stok - 1),
                      })
                    }
                    className="h-8 w-8 rounded-lg border border-[#EAD6BE] font-bold hover:bg-[#F5EBE0]"
                  >
                    −
                  </button>
                  <span className="min-w-16 text-center text-sm font-bold">
                    {product.stok} kain
                  </span>
                  <button
                    type="button"
                    aria-label={`Tambah stok ${product.nama_produk}`}
                    onClick={() =>
                      updateProduct(product, { stok: product.stok + 1 })
                    }
                    className="h-8 w-8 rounded-lg border border-[#EAD6BE] font-bold hover:bg-[#F5EBE0]"
                  >
                    +
                  </button>
                </div>
                <select
                  aria-label={`Status stok ${product.nama_produk}`}
                  value={product.status_stok}
                  onChange={(event) =>
                    updateProduct(product, {
                      status_stok: event.target.value,
                    })
                  }
                  className="rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm"
                >
                  <option>Ready Stock</option>
                  <option>Pre-Order</option>
                </select>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
                Transaksi ({orders.length} Order)
              </p>
              <h2 className="mt-1 text-xl font-extrabold">
                Pesanan & Pembayaran
              </h2>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="rounded-lg border border-[#EAD6BE] px-3 py-2 text-xs font-bold hover:bg-[#FAF6F0]"
            >
              Muat ulang
            </button>
          </div>

          {orders.length === 0 ? (
            <p className="mt-5 rounded-xl bg-[#FAF6F0] p-5 text-center text-sm text-[#7A4F2E]">
              Belum ada pesanan tersimpan.
            </p>
          ) : (
            <div className="mt-4 max-h-[36rem] space-y-4 overflow-y-auto pr-1">
              {orders.map((order) => (
                <article
                  key={order.id_pesanan}
                  className="rounded-xl border border-[#EAD6BE] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#A67C52]">
                        {order.kode_order} · Pelanggan {order.id_pelanggan} ·{" "}
                        <span className="rounded bg-[#FAF6F0] px-1.5 py-0.5 text-[#3B2312]">
                          {order.status_pesanan}
                        </span>
                      </p>
                      <h3 className="mt-1 font-bold">{order.nama_pelanggan}</h3>
                      <p className="text-sm text-[#7A4F2E]">
                        {order.nama_produk} · {order.jumlah} potong ·{" "}
                        {money(order.total_harga)}
                      </p>
                      <p className="mt-1 text-xs text-[#7A4F2E]">
                        Tanggal:{" "}
                        {new Date(order.dibuat_pada).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                        {order.alamat ? ` · ${order.alamat}` : ""}
                      </p>
                    </div>
                    {order.whatsapp ? (
                      <a
                        href={customerWhatsApp(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Konfirmasi via WhatsApp
                      </a>
                    ) : (
                      <span className="rounded-lg bg-[#F5EBE0] px-3 py-2 text-xs font-semibold text-[#7A4F2E]">
                        No. WA tidak dicatat
                      </span>
                    )}
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-[#5C3A21]">
                      Status pembayaran
                      <select
                        value={order.status_pembayaran}
                        onChange={(event) =>
                          saveOrderStatuses(order, {
                            status_pembayaran: event.target.value,
                          })
                        }
                        className="mt-1 block w-full rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm text-[#3B2312]"
                      >
                        {PAYMENT_STATUSES.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-semibold text-[#5C3A21]">
                      Status pengerjaan
                      <select
                        value={order.status_pengerjaan}
                        onChange={(event) =>
                          saveOrderStatuses(order, {
                            status_pengerjaan: event.target.value,
                          })
                        }
                        className="mt-1 block w-full rounded-lg border border-[#EAD6BE] bg-white px-3 py-2 text-sm text-[#3B2312]"
                      >
                        {WORK_STATUSES.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <p className="mt-3 text-xs text-[#7A4F2E]">
                    DP 50%: {money(order.nominal_dp)} · Cuaca:{" "}
                    {order.kondisi_cuaca || "cerah"} · Estimasi:{" "}
                    {order.estimasi_hari} hari
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}