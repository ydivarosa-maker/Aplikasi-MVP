"use client";

import { useCallback, useEffect, useState } from "react";
import { FALLBACK_PRODUCTS } from "../../services/batikApi";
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
  return {
    ...product,
    id_produk: product.id_produk ?? product.id ?? `produk-${index + 1}`,
    nama_produk: product.nama_produk ?? product.name ?? "Motif Batik",
    kategori: product.kategori ?? product.motif ?? "Batik Cap Pamekasan",
    harga: Number(product.harga ?? product.price ?? 0),
    stok: stock,
    status_stok:
      product.status_stok ?? (stock > 0 ? "Ready Stock" : "Pre-Order"),
    estimasi_hari: Number(product.estimasi_hari ?? product.lead_time ?? 14),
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
    order.jumlah ?? order.quantity ?? itemsQuantity ?? 1,
  );
  const unitPrice = Number(
    order.harga_satuan ??
      order.harga ??
      firstItem.harga_satuan ??
      product.harga ??
      product.price ??
      0,
  );
  const backendStatus = order.status_pesanan;
  const itemNames = items
    .map(
      (item) =>
        item.nama_produk ??
        item.produk?.nama_produk ??
        item.product?.name ??
        item.produk?.name,
    )
    .filter(Boolean);
  const itemsTotal = items.length
    ? items.reduce(
        (total, item) =>
          total +
          Number(item.harga_satuan ?? item.harga ?? item.price ?? 0) *
            Number(item.jumlah ?? item.quantity ?? 0),
        0,
      )
    : null;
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
    id_pelanggan: order.id_pelanggan ?? order.customer_id ?? "-",
    nama_pelanggan:
      order.nama_pelanggan ?? order.customer_name ?? order.nama ?? "Pelanggan",
    whatsapp:
      order.whatsapp ?? order.nomor_whatsapp ?? order.no_whatsapp ?? order.no_wa ?? "",
    alamat:
      order.alamat ??
      order.alamat_pengiriman ??
      order.address ??
      order.pelanggan?.alamat ??
      "",
    nama_produk:
      order.nama_produk ??
      (itemNames.length ? itemNames.join(", ") : null) ??
      product.nama_produk ??
      product.name ??
      "Produk batik",
    jumlah: quantity,
    harga_satuan: unitPrice,
    total_harga: Number(
      order.total_harga ??
        order.total ??
        order.amount ??
        itemsTotal ??
        unitPrice * quantity,
    ),
    nominal_dp: Number(
      order.nominal_dp ?? order.dp_50 ?? order.total_dp ?? unitPrice * quantity * 0.5,
    ),
    status_pembayaran: paymentStatus,
    status_pengerjaan: workStatus,
    dibuat_pada:
      order.dibuat_pada ??
      order.created_at ??
      order.tanggal_pesanan ??
      new Date().toISOString(),
  };
}

function mergeById(...lists) {
  const merged = new Map();
  lists.flat().forEach((item, index) => {
    const key = String(item.id_produk ?? item.id_pesanan ?? item.id);
    merged.set(key || `item-${index}`, item);
  });
  return [...merged.values()];
}

function SalesReport({ orders }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    const months = [];
    const now = new Date();
    for (let offset = 4; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      months.push({
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString("id-ID", { month: "short" }),
        total: 0,
      });
    }
    orders.forEach((order) => {
      if (order.status_pembayaran === "Belum DP") return;
      const date = new Date(order.dibuat_pada);
      if (Number.isNaN(date.getTime())) return;
      const month = months.find(
        (item) =>
          item.key === `${date.getFullYear()}-${date.getMonth()}`,
      );
      if (month) {
        month.total +=
          order.status_pembayaran === "Lunas 100%"
            ? order.total_harga
            : order.nominal_dp;
      }
    });
    setData(months);
  }, [orders]);
  const maximum = Math.max(1, ...data.map((item) => item.total));

  return (
    <section className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
            Laporan internal
          </p>
          <h2 className="mt-1 text-xl font-extrabold">Omzet terkonfirmasi</h2>
        </div>
        <span className="text-xs text-[#7A4F2E]">5 bulan terakhir</span>
      </div>
      <div className="mt-5 grid h-44 grid-cols-5 items-end gap-3 border-b border-[#EAD6BE] px-2">
        {data.map((item) => (
          <div
            key={item.key}
            className="flex h-full flex-col items-center justify-end gap-2"
          >
            <span className="max-w-full truncate text-[10px] text-[#7A4F2E]">
              {item.total ? money(item.total) : "—"}
            </span>
            <div
              title={`${item.label}: ${money(item.total)}`}
              className="w-full max-w-12 rounded-t-lg bg-[#A67C52] transition-all"
              style={{
                height: `${Math.max(4, (item.total / maximum) * 100)}%`,
              }}
            />
            <span className="text-xs font-semibold">{item.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-[#7A4F2E]">
        Menghitung DP 50% dan pelunasan yang sudah dikonfirmasi.
      </p>
    </section>
  );
}

export default function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [newProduct, setNewProduct] = useState({
    nama_produk: "",
    kategori: "",
    harga: "",
    stok: "0",
    status_stok: "Pre-Order",
    estimasi_hari: "14",
    deskripsi: "",
  });

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    const localOrders = readLocalOrders().map(normalizeOrder);
    const localProducts = readLocalProducts().map(normalizeProduct);
    setOrders(localOrders);
    setProducts(
      mergeById(
        FALLBACK_PRODUCTS.map(normalizeProduct),
        localProducts,
      ).map(normalizeProduct),
    );

    try {
      const [ordersResponse, productsResponse] = await Promise.all([
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/admin/products", { cache: "no-store" }),
      ]);
      if (ordersResponse.status === 401 || productsResponse.status === 401) {
        window.location.assign("/admin");
        return;
      }
      const [ordersResult, productsResult] = await Promise.all([
        ordersResponse.json(),
        productsResponse.json(),
      ]);
      const backendOrders = ordersResponse.ok
        ? (ordersResult.orders || []).map(normalizeOrder)
        : [];
      const backendProducts = productsResponse.ok
        ? (productsResult.products || []).map(normalizeProduct)
        : [];
      setOrders(
        mergeById(backendOrders, localOrders)
          .map(normalizeOrder)
          .sort(
            (left, right) =>
              new Date(right.dibuat_pada) - new Date(left.dibuat_pada),
          ),
      );
      setProducts(
        mergeById(
          FALLBACK_PRODUCTS.map(normalizeProduct),
          backendProducts,
          localProducts,
        ).map(normalizeProduct),
      );
      setBackendOnline(
        Boolean(
          ordersResult.backendOnline || productsResult.backendOnline,
        ),
      );
    } catch {
      setBackendOnline(false);
      setNotice("Backend tidak terhubung. Data lokal tetap ditampilkan.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const pendingDp = orders.filter(
    (order) => order.status_pembayaran === "Belum DP",
  ).length;
  const inProduction = orders.filter(
    (order) =>
      order.status_pengerjaan === "Proses Canting & Pewarnaan",
  ).length;
  const confirmedRevenue = orders.reduce((total, order) => {
    if (order.status_pembayaran === "Lunas 100%") {
      return total + order.total_harga;
    }
    if (order.status_pembayaran === "DP 50% Lunas") {
      return total + order.nominal_dp;
    }
    return total;
  }, 0);

  function persistProducts(nextProducts) {
    saveLocalProducts(nextProducts);
    setProducts(nextProducts);
  }

  async function saveOrderStatuses(order, changes) {
    const updatedOrder = { ...order, ...changes };
    const nextOrders = updateLocalOrder(order.id_pesanan, changes);
    if (!nextOrders.some((item) => String(item.id_pesanan) === String(order.id_pesanan))) {
      saveLocalOrder(updatedOrder);
      setOrders([updatedOrder, ...orders]);
    } else {
      setOrders(
        orders.map((item) =>
          String(item.id_pesanan) === String(order.id_pesanan)
            ? updatedOrder
            : item,
        ),
      );
    }
    setNotice("Status tersimpan di perangkat ini.");

    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_pesanan: order.id_pesanan,
          status_pembayaran:
            changes.status_pembayaran ?? order.status_pembayaran,
          status_pengerjaan:
            changes.status_pengerjaan ?? order.status_pengerjaan,
        }),
      });
      if (response.ok) {
        setNotice("Status pesanan tersimpan dan tersinkron ke backend.");
      } else {
        setNotice(
          "Status tersimpan lokal, tetapi belum tersinkron ke backend.",
        );
      }
    } catch {
      setNotice("Status tersimpan lokal; backend sedang offline.");
    }
  }

  async function addProduct(event) {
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

    const optimistic = [product, ...products];
    persistProducts(optimistic);
    setNewProduct({
      nama_produk: "",
      kategori: "",
      harga: "",
      stok: "0",
      status_stok: "Pre-Order",
      estimasi_hari: "14",
      deskripsi: "",
    });

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      });
      if (!response.ok) {
        setNotice("Produk ditambahkan di perangkat ini, belum tersinkron ke backend.");
        return;
      }
      const result = await response.json();
      if (result.product) {
        const savedProduct = normalizeProduct(
          result.product.data || result.product,
        );
        const nextProducts = products.filter(
          (item) => String(item.id_produk) !== String(product.id_produk),
        );
        persistProducts([savedProduct, ...nextProducts]);
      }
      setNotice("Produk berhasil ditambahkan dan tersinkron ke backend.");
    } catch {
      setNotice("Produk ditambahkan lokal; backend sedang offline.");
    }
  }

  async function updateProduct(product, changes) {
    const updated = normalizeProduct({ ...product, ...changes });
    const nextProducts = products.map((item) =>
      String(item.id_produk) === String(product.id_produk) ? updated : item,
    );
    persistProducts(nextProducts);

    try {
      const response = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_produk: product.id_produk,
          stok: updated.stok,
          status_stok: updated.status_stok,
        }),
      });
      setNotice(
        response.ok
          ? "Stok dan status produk tersinkron ke backend."
          : "Perubahan produk tersimpan lokal, belum tersinkron ke backend.",
      );
    } catch {
      setNotice("Perubahan produk tersimpan lokal; backend sedang offline.");
    }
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
      `Halo ${order.nama_pelanggan}, kami dari Safiranaila Batik mengonfirmasi pesanan #${order.id_pesanan}.`,
    );
    return `https://api.whatsapp.com/send?phone=${phone}&text=${text}`;
  }

  return (
    <main className="min-h-screen bg-[#FAF6F0] px-4 py-6 text-[#3B2312] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#3B2312] px-5 py-4 text-white shadow-lg">
          <div>
            <a href="/" className="text-xs font-semibold text-[#EAD6BE] hover:underline">
              Safiranaila Batik
            </a>
            <h1 className="mt-1 text-2xl font-black">Dashboard Pengelola</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs">
              {backendOnline ? "Backend tersambung" : "Mode lokal"}
            </span>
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
            ["Total Pesanan", orders.length],
            ["Menunggu DP 50%", pendingDp],
            ["Dalam Produksi", inProduction],
            ["Omzet Terkonfirmasi", money(confirmedRevenue)],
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
          <SalesReport orders={orders} />
          <section className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
              Catatan operasional
            </p>
            <h2 className="mt-1 text-xl font-extrabold">Ringkasan pesanan</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#7A4F2E]">
              Omzet menghitung pembayaran yang sudah dikonfirmasi: nominal DP
              untuk status DP 50% Lunas dan total harga untuk status Lunas 100%.
            </p>
            {isLoading && (
              <p className="mt-4 text-sm text-[#8E653E]">Memuat data dashboard...</p>
            )}
          </section>
        </section>

        <section className="mt-6 rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
                Persediaan
              </p>
              <h2 className="mt-1 text-xl font-extrabold">Manajemen Produk & Stok</h2>
            </div>
            <span className="text-xs text-[#7A4F2E]">
              Perubahan offline tersimpan pada browser ini.
            </span>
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
                setNewProduct({ ...newProduct, nama_produk: event.target.value })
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

          <div className="mt-4 divide-y divide-[#F5EBE0]">
            {products.map((product) => (
              <article
                key={product.id_produk}
                className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"
              >
                <div>
                  <h3 className="font-bold">{product.nama_produk}</h3>
                  <p className="text-xs text-[#7A4F2E]">
                    {product.kategori} · {money(product.harga)}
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
                Transaksi
              </p>
              <h2 className="mt-1 text-xl font-extrabold">Pesanan & Pembayaran</h2>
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
              Belum ada pesanan tersimpan. Pesanan offline hanya tersedia pada
              browser/perangkat tempat pesanan dibuat.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {orders.map((order) => (
                <article
                  key={order.id_pesanan}
                  className="rounded-xl border border-[#EAD6BE] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#A67C52]">
                        Pesanan #{order.id_pesanan} · Pelanggan #{order.id_pelanggan}
                      </p>
                      <h3 className="mt-1 font-bold">{order.nama_pelanggan}</h3>
                      <p className="text-sm text-[#7A4F2E]">
                        {order.nama_produk} × {order.jumlah} · {money(order.total_harga)}
                      </p>
                      <p className="mt-1 text-xs text-[#7A4F2E]">
                        {order.alamat || "Alamat belum tercatat"}
                      </p>
                    </div>
                    {order.whatsapp && (
                      <a
                        href={customerWhatsApp(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Konfirmasi via WhatsApp
                      </a>
                    )}
                    {!order.whatsapp && (
                      <span className="rounded-lg bg-[#F5EBE0] px-3 py-2 text-xs font-semibold text-[#7A4F2E]">
                        Nomor WhatsApp pelanggan tidak dicatat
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
                    DP: {money(order.nominal_dp)} · Cuaca:{" "}
                    {order.kondisi_cuaca || "—"}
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