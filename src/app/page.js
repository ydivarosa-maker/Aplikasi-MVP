"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAllProducts,
  checkBackendHealth,
  FALLBACK_PRODUCTS,
} from "../services/batikApi";
import WeatherCalculator from "../components/WeatherCalculator";
import CheckoutForm from "../components/CheckoutForm";
import AnalyticsChart from "../components/AnalyticsChart";

export default function HomePage() {
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [filterStatus, setFilterStatus] = useState("Semua");

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [completedCustomers, setCompletedCustomers] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [weatherCondition, setWeatherCondition] = useState("Cerah");
  const [isHydrated, setIsHydrated] = useState(false);

  const handleWeatherChange = useCallback((weatherVal) => {
    setWeatherCondition(weatherVal);
  }, []);

  // 1. Muat riwayat nomor urut pelanggan & pilihan kain terakhir saat halaman dibuka / di-refresh
  useEffect(() => {
    const savedCount = Number(
      window.localStorage.getItem("safiranaila_customer_count") || 0,
    );
    setCompletedCustomers(savedCount);

    const savedProductRaw = window.localStorage.getItem(
      "safiranaila_selected_product",
    );
    if (savedProductRaw) {
      try {
        setSelectedProduct(JSON.parse(savedProductRaw));
      } catch {
        setSelectedProduct(null);
      }
    }

    const savedQty = Number(
      window.localStorage.getItem("safiranaila_quantity") || 1,
    );
    setQuantity(savedQty > 0 ? savedQty : 1);
    setIsHydrated(true);

    async function loadInitialData() {
      const online = await checkBackendHealth();
      setIsBackendOnline(online);

      const { products: fetchedList } = await fetchAllProducts();
      setProducts(fetchedList);
    }
    loadInitialData();
  }, []);

  // ID Pelanggan selalu menampilkan urutan berikutnya (1, 2, 3, ...) dan tidak pernah kosong
  const nextCustomerId = completedCustomers + 1;

  // Klik "+ Pilih Kain" -> simpan pilihan ke localStorage; klik lagi -> batal & kembali seperti semula
  const handleToggleSelectProduct = (product) => {
    if (selectedProduct?.id_produk === product.id_produk) {
      setSelectedProduct(null);
      setQuantity(1);
      window.localStorage.removeItem("safiranaila_selected_product");
      window.localStorage.setItem("safiranaila_quantity", "1");
    } else {
      setSelectedProduct(product);
      setQuantity(1);
      window.localStorage.setItem(
        "safiranaila_selected_product",
        JSON.stringify(product),
      );
      window.localStorage.setItem("safiranaila_quantity", "1");
    }
  };

  // Pembatalan dari keranjang -> ID tetap di nomor saat ini (tidak bertambah)
  const handleCancelSelection = () => {
    setSelectedProduct(null);
    setQuantity(1);
    window.localStorage.removeItem("safiranaila_selected_product");
    window.localStorage.setItem("safiranaila_quantity", "1");
  };

  // Ubah jumlah kain sekaligus simpan ke localStorage
  const handleQuantityChange = (newQty) => {
    setQuantity(newQty);
    window.localStorage.setItem("safiranaila_quantity", String(newQty));
  };

  // Saat pesanan selesai dikirim ke WhatsApp -> ID naik permanen (+1) untuk pelanggan berikutnya
  const handleOrderCompleted = () => {
    const updatedCount = completedCustomers + 1;
    setCompletedCustomers(updatedCount);
    window.localStorage.setItem(
      "safiranaila_customer_count",
      String(updatedCount),
    );

    setSelectedProduct(null);
    setQuantity(1);
    window.localStorage.removeItem("safiranaila_selected_product");
    window.localStorage.setItem("safiranaila_quantity", "1");
  };

  const filteredProducts =
    filterStatus === "Semua"
      ? products
      : products.filter((p) => p.status_stok === filterStatus);

  const activeProduct = selectedProduct || products[0] || FALLBACK_PRODUCTS[0];
  const isPreOrder = activeProduct?.status_stok === "Pre-Order";
  const baseDays =
    Number(activeProduct?.estimasi_hari) || (isPreOrder ? 14 : 1);
  const extraWeatherDays = !isPreOrder
    ? 0
    : weatherCondition === "Hujan"
      ? 5
      : weatherCondition === "Berawan"
        ? 2
        : 0;
  const totalEstimatedDays = baseDays + extraWeatherDays;

  const consultationWaUrl = `https://api.whatsapp.com/send?phone=6285935019673&text=${encodeURIComponent(
    "Halo Bu Sofiya (E-BATIK), saya ingin berkonsultasi mengenai pemesanan kain Batik Cap Pamekasan.",
  )}`;

  return (
    <div className="app-shell min-h-screen bg-[#FAF6F0] text-[#3B2312] relative pb-24">
      {/* Top Bar Identitas */}
      <div className="app-topbar bg-white border-b border-[#EAD6BE] px-4 sm:px-6 py-3 flex items-center justify-between">
        <span className="font-black tracking-wide text-sm text-[#3B2312]">
          E-<span className="italic text-[#A67C52]">BATIK</span>
        </span>
        <div className="flex items-center gap-3">
          <span
            className={`api-status-dot ${isBackendOnline ? "is-online" : ""}`}
            title={isBackendOnline ? "API terhubung" : "Mode katalog"}
            aria-label={isBackendOnline ? "API terhubung" : "Mode katalog"}
          />
          <a href="#katalog-section" aria-label="Cari katalog" className="text-[#EAD6BE] hover:text-white">⌕</a>
          <a href="#checkout-section" aria-label="Keranjang pesanan" className="text-[#EAD6BE] hover:text-white">♧</a>
          <a
            href="#checkout-section"
            title="Akun & Checkout"
            className="w-7 h-7 rounded-lg bg-[#A67C52] text-white flex items-center justify-center text-xs font-bold"
          >
            👤
          </a>
        </div>
      </div>

      {/* Navbar Cokelat Sogan Gelap E-BATIK OFFICIAL */}
      <header className="desktop-nav sticky top-0 z-30 max-w-6xl mx-auto px-4 pt-3">
        <nav className="bg-[#3B2312] text-white rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-lg border border-[#5C3A21]">
          <div className="flex items-center gap-2.5">
            <span className="font-extrabold tracking-wide text-sm text-white">
              E-BATIK PAMEKASAN
            </span>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest bg-[#A67C52] text-white rounded">
              OFFICIAL
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium text-[#EAD6BE]">
            <a href="#beranda" className="text-white font-bold">
              • Beranda
            </a>
            <a href="#grafik-section" className="hover:text-white transition">
              Grafik & Analitik
            </a>
            <a href="#katalog-section" className="hover:text-white transition">
              Katalog
            </a>
            <a href="#checkout-section" className="hover:text-white transition">
              Status Cuaca
            </a>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#katalog-section"
              className="px-2.5 py-1.5 rounded-lg bg-[#5C3A21] border border-[#7A4F2E] text-xs hover:bg-[#7A4F2E] transition"
            >
              🔍
            </a>
            <a
              href="#checkout-section"
              className="px-3 py-1.5 rounded-lg bg-[#A67C52] border border-[#EAD6BE]/40 text-white text-xs font-bold hover:bg-[#8E653E] transition"
            >
              🛍️ ( {selectedProduct ? quantity : 0} )
            </a>
          </div>
        </nav>
      </header>

      <section id="beranda" className="hero-landing">
        <div className="hero-seal" aria-hidden="true">✦</div>
        <span className="eyebrow">◉ Batik cap khas Pamekasan, Madura</span>
        <h1>
          BATIK CAP <em>PAMEKASAN</em>
        </h1>
        <p>
          Temukan keindahan batik cap Pamekasan dari E-BATIK. Motif khas Madura
          dibuat dengan teknik cap oleh perajin berpengalaman, dipadukan warna
          sogan yang kaya karakter untuk menemani berbagai momen istimewa.
        </p>
        <div className="hero-actions">
          <a href="#katalog-section" className="button-primary">Lihat Katalog</a>
          <a href="#checkout-section" className="button-secondary">Pesan Sekarang</a>
        </div>
        <div className="hero-promises">
          <span><b>✣</b> Motif Batik Cap</span>
          <span><b>♢</b> Khas Pamekasan</span>
          <span><b>✦</b> Warna Sogan</span>
        </div>
      </section>

      <section id="grafik-section" className="analytics-section">
        <AnalyticsChart
          weatherCondition={weatherCondition}
          baseDays={baseDays}
        />
      </section>

      <main className="main-content">
        <section id="about-section" className="about-section">
          <div className="section-heading">
            <span className="eyebrow">Artisan & Filosofi</span>
            <h2>Tentang E-BATIK</h2>
          </div>
          <div className="artisan-artwork">
            <img
              src="/profil-perajin-batik.jpg"
              alt="Perajin sedang membuat batik cap di rumah produksi"
              className="artisan-photo"
            />
            <span className="artwork-caption">Proses Batik Cap · Pamekasan</span>
          </div>
          <div className="artisan-details">
            <p><b>Pengelola Galeri</b><span>Ibu Sofiya</span></p>
            <p><b>Spesialis Motif</b><span>Batik cap khas Pamekasan, motif sogan dan Sekar Jagad</span></p>
            <p><b>Sentra Produksi</b><span>Pamekasan, Pulau Madura, Jawa Timur</span></p>
            <h3>Kenapa memilih E-BATIK?</h3>
            <p className="about-copy">
              E-BATIK menghadirkan batik cap khas Pamekasan dengan motif yang
              kaya karakter dan warna sogan yang menawan. Setiap kain dipilih
              dengan cermat dan dibuat oleh perajin berpengalaman untuk menjaga
              kualitas serta kenyamanan saat dikenakan.
            </p>
          </div>
        </section>

        <section id="katalog-section" className="catalog-section">
          <div className="section-heading">
            <span className="eyebrow">Koleksi Terpilih</span>
            <h2>Katalog Batik Cap</h2>
            <p>Pilih batik cap khas Pamekasan, tersedia ready stock maupun pre-order.</p>
          </div>
          <div className="catalog-toolbar">
            <p>
              Antrean berikutnya: <strong>Pelanggan #{isHydrated ? nextCustomerId : 1}</strong>
            </p>
            <div className="catalog-filters" aria-label="Filter katalog">
              {["Semua", "Ready Stock", "Pre-Order"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterStatus(tab)}
                  aria-pressed={filterStatus === tab}
                  className={filterStatus === tab ? "filter-active" : ""}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="product-list">
            {filteredProducts.map((product, idx) => {
              const isSelected =
                selectedProduct?.id_produk === product.id_produk;
              return (
                <article
                  key={product.id_produk}
                  className={`catalog-card ${isSelected ? "catalog-card-selected" : ""}`}
                >
                  <div className={`product-artwork product-artwork-${idx % 4}`}>
                    <span className="product-tag">
                      {product.status_stok === "Ready Stock"
                        ? "Ready Stock"
                        : "Pre-Order"}
                    </span>
                    <span className="product-artwork-name">{product.nama_produk}</span>
                    <span className="product-artwork-category">{product.kategori}</span>
                  </div>
                  <div className="product-details">
                    <div className="product-heading">
                      <h3>{product.nama_produk}</h3>
                      <strong>Rp {Number(product.harga).toLocaleString("id-ID")}</strong>
                    </div>
                    <p>{product.deskripsi}</p>
                    <ul>
                      <li>{product.status_stok === "Ready Stock" ? `Ready stock ${product.stok} kain` : "Pengerjaan setelah konfirmasi pesanan"}</li>
                      <li>Motif batik cap khas Pamekasan</li>
                      <li>Detail motif rapi dengan warna khas Madura</li>
                    </ul>
                    <button
                      type="button"
                      onClick={() => handleToggleSelectProduct(product)}
                      className="product-order-button"
                      aria-pressed={isSelected}
                    >
                      {isSelected ? "✓ Dipilih (Batalkan)" : "🛒 Pesan Sekarang"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section id="checkout-section" className="checkout-section">
          <div className="section-heading">
            <span className="eyebrow">Integrasi Cuaca & Pemesanan</span>
            <h2>Kalkulator Cuaca & DP 50%</h2>
            <p>Perkiraan waktu pengerjaan menyesuaikan kondisi cuaca Pamekasan.</p>
          </div>
          <WeatherCalculator
            baseDays={baseDays}
            isPreOrder={isPreOrder}
            selectedWeather={weatherCondition}
            onWeatherChange={handleWeatherChange}
          />
          <CheckoutForm
            customerId={isHydrated ? nextCustomerId : 1}
            selectedProduct={selectedProduct}
            onCancelSelection={handleCancelSelection}
            quantity={quantity}
            onChangeQuantity={handleQuantityChange}
            weatherCondition={weatherCondition}
            estimatedDays={totalEstimatedDays}
            onOrderCompleted={handleOrderCompleted}
          />
        </section>

      </main>

      {/* Tombol Mengambang Gateway WhatsApp: Konsultasi Bu Sofiya (085935019673) */}
      <a
        href={consultationWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="consultation-link fixed bottom-20 sm:bottom-5 right-4 sm:right-5 z-40 flex items-center gap-3 bg-white border border-[#EAD6BE] shadow-xl rounded-2xl px-4 py-2.5 hover:scale-[1.02] transition"
      >
        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
          💬
        </div>
        <div className="pr-1">
          <span className="block text-[9px] font-bold uppercase tracking-wider text-[#8E653E]">
            Gateway WhatsApp
          </span>
          <span className="text-xs font-extrabold text-[#3B2312] flex items-center gap-1.5">
            Konsultasi Bu Sofiya
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
          </span>
        </div>
      </a>

      <nav
        className="mobile-bottom-nav fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-[#EAD6BE] bg-white/95 px-2 py-2 backdrop-blur sm:hidden"
        aria-label="Navigasi utama"
      >
        <a href="#beranda" className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#EAD6BE]">
          <span aria-hidden="true">⌂</span>Home
        </a>
        <a href="#katalog-section" className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#EAD6BE]">
          <span aria-hidden="true">▦</span>Katalog
        </a>
        <a href="#checkout-section" className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#EAD6BE]">
          <span aria-hidden="true">☼</span>Cuaca
        </a>
        <a href="#about-section" className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#EAD6BE]">
          <span aria-hidden="true">◇</span>About
        </a>
        <a href="#checkout-section" className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#EAD6BE]">
          <span aria-hidden="true">▣</span>Kontak
        </a>
      </nav>
    </div>
  );
}
