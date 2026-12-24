"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAllProducts,
  checkBackendHealth,
  FALLBACK_PRODUCTS,
  MOTIF_CATALOG,
} from "../services/batikApi";
import WeatherCalculator from "../components/WeatherCalculator";
import CheckoutForm from "../components/CheckoutForm";
import { readLocalProducts } from "../lib/localStore";

function ProductArtwork({ product, index, isTop10 }) {
  const imageFromApi =
    product.gambar_url ||
    product.image_url ||
    product.foto_url ||
    product.image;
  const motifCode = String(product.kode_motif || "").replace(
    /[^a-zA-Z0-9_-]/g,
    "",
  );
  const imageSrc =
    imageFromApi || (motifCode ? `/images/batik/${motifCode}.jpg` : "");
  const [failedImageSrc, setFailedImageSrc] = useState("");
  const showImage = Boolean(imageSrc) && failedImageSrc !== imageSrc;

  return (
    <div
      className={`product-artwork product-artwork-${index % 4} ${
        showImage ? "product-artwork-has-photo" : ""
      }`}
    >
      {showImage && (
        <img
          className="product-photo"
          src={imageSrc}
          alt={product.nama_produk}
          loading="lazy"
          onError={() => setFailedImageSrc(imageSrc)}
        />
      )}
      <span
        className={`product-tag ${
          isTop10 ? "product-tag-ready" : "product-tag-preorder"
        }`}
      >
        {isTop10
          ? `Top #${product.peringkat_spk} SPK`
          : product.rekomendasi_konsumen || product.status_stok}
      </span>
      {!showImage && (
        <span className="product-artwork-emblem" aria-hidden="true">
          ✦
        </span>
      )}
      <span className="product-artwork-category">
        {product.kode_motif}
        {!product.catalog_only && ` · ${product.kategori}`}
      </span>
    </div>
  );
}

export default function HomePage() {
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [filterRekomendasi, setFilterRekomendasi] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [completedCustomers, setCompletedCustomers] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [weatherCondition, setWeatherCondition] = useState("Cerah");
  const [isHydrated, setIsHydrated] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(true);
  const [activeNavItem, setActiveNavItem] = useState("beranda");

  const handleWeatherChange = useCallback((weatherVal) => {
    setWeatherCondition(weatherVal);
  }, []);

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

    const savedCartRaw = window.localStorage.getItem("safiranaila_cart");
    if (savedCartRaw) {
      try {
        const parsedCart = JSON.parse(savedCartRaw);
        if (Array.isArray(parsedCart)) setCartItems(parsedCart);
      } catch {
        setCartItems([]);
      }
    }
    setIsHydrated(true);
    if (window.sessionStorage.getItem("safiranaila_welcome_seen") === "true") {
      setIsWelcomeOpen(false);
    }

    async function loadInitialData() {
      const online = await checkBackendHealth();
      setIsBackendOnline(online);

      const { products: fetchedList, isLive } = await fetchAllProducts({
        urutkan: "spk",
      });

      const mergedProducts = new Map(
        MOTIF_CATALOG.map((product) => [product.kode_motif, product]),
      );
      const mergeProduct = (product) => {
        const key = String(
          product.kode_motif || `ID-${product.id_produk}`,
        );
        mergedProducts.set(key, {
          ...mergedProducts.get(key),
          ...product,
          catalog_only: false,
        });
      };
      fetchedList.forEach(mergeProduct);

      if (!isLive) {
        readLocalProducts().forEach((product) => {
          mergeProduct(product);
        });
      }

      const completeCatalog = [...mergedProducts.values()].sort((a, b) => {
        if (a.catalog_only !== b.catalog_only) {
          return a.catalog_only ? 1 : -1;
        }
        if (!a.catalog_only) {
          const rankDifference =
            Number(a.peringkat_spk) - Number(b.peringkat_spk);
          if (rankDifference) return rankDifference;
        }
        return a.kode_motif.localeCompare(b.kode_motif);
      });
      setProducts(completeCatalog);
    }
    loadInitialData();
  }, []);

  const nextCustomerId = completedCustomers + 1;

  const handleEstimateProductChange = (productId) => {
    const product = products.find(
      (item) => String(item.id_produk) === String(productId),
    );
    if (!product) {
      handleCancelSelection();
      return;
    }

    setSelectedProduct(product);
    setQuantity(1);
    window.localStorage.setItem(
      "safiranaila_selected_product",
      JSON.stringify(product),
    );
    window.localStorage.setItem("safiranaila_quantity", "1");
  };

  const handleCancelSelection = () => {
    setSelectedProduct(null);
    setQuantity(1);
    window.localStorage.removeItem("safiranaila_selected_product");
    window.localStorage.setItem("safiranaila_quantity", "1");
  };

  const handleQuantityChange = (newQty) => {
    setQuantity(newQty);
    window.localStorage.setItem("safiranaila_quantity", String(newQty));
  };

  const saveCart = (nextCart) => {
    setCartItems(nextCart);
    window.localStorage.setItem("safiranaila_cart", JSON.stringify(nextCart));
  };

  const handleAddToCart = (product) => {
    const existing = cartItems.find(
      (item) => String(item.id_produk) === String(product.id_produk),
    );
    const nextCart = existing
      ? cartItems.map((item) =>
          String(item.id_produk) === String(product.id_produk)
            ? { ...item, quantity: Number(item.quantity || 1) + 1 }
            : item,
        )
      : [...cartItems, { ...product, quantity: 1 }];
    saveCart(nextCart);
    setSelectedProduct(product);
    setQuantity(existing ? existing.quantity + 1 : 1);
    window.localStorage.setItem(
      "safiranaila_selected_product",
      JSON.stringify(product),
    );
    window.localStorage.setItem(
      "safiranaila_quantity",
      String(existing ? existing.quantity + 1 : 1),
    );
  };

  const handleCartQuantityChange = (productId, newQty) => {
    const quantityValue = Number(newQty);
    if (quantityValue <= 0) {
      handleRemoveFromCart(productId);
      return;
    }

    saveCart(
      cartItems.map((item) =>
        String(item.id_produk) === String(productId)
          ? { ...item, quantity: quantityValue }
          : item,
      ),
    );
  };

  const handleRemoveFromCart = (productId) => {
    saveCart(
      cartItems.filter((item) => String(item.id_produk) !== String(productId)),
    );
    if (String(selectedProduct?.id_produk) === String(productId)) {
      setSelectedProduct(null);
      setQuantity(1);
      window.localStorage.removeItem("safiranaila_selected_product");
      window.localStorage.setItem("safiranaila_quantity", "1");
    }
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );
  const cartSubtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.harga || 0) * Number(item.quantity || 0),
    0,
  );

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
    saveCart([]);
  };

  const filteredProducts = products.filter((p) => {
    const matchRekomendasi =
      filterRekomendasi === "Semua" ||
      p.rekomendasi_konsumen === filterRekomendasi;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      String(p.nama_produk || "")
        .toLowerCase()
        .includes(q) ||
      String(p.kode_motif || "")
        .toLowerCase()
        .includes(q) ||
      String(p.kategori || "")
        .toLowerCase()
        .includes(q);
    return matchRekomendasi && matchSearch;
  });

  const activeProduct = selectedProduct || products[0] || FALLBACK_PRODUCTS[0];
  const isPreOrder = activeProduct?.status_stok === "Pre-Order";
  const maxCartDays =
    cartItems.length > 0
      ? Math.max(...cartItems.map((i) => Number(i.estimasi_hari) || 4))
      : Number(activeProduct?.estimasi_hari) || 4;
  // Sinkron dengan backend FastAPI v2.1.0: hujan menambah +3 hari pengerjaan
  const extraWeatherDays =
    String(weatherCondition).toLowerCase() === "hujan" ? 3 : 0;
  const totalEstimatedDays = maxCartDays + extraWeatherDays;

  const consultationWaUrl = `https://api.whatsapp.com/send?phone=6285104017188&text=${encodeURIComponent(
    "Halo Bu Sofiya (Safiranaila Batik), saya ingin berkonsultasi mengenai pemesanan kain Batik Cap Pamekasan.",
  )}`;

  const handleBuyNow = (product) => {
    handleAddToCart(product);
    document
      .getElementById("checkout-section")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCloseWelcome = () => {
    window.sessionStorage.setItem("safiranaila_welcome_seen", "true");
    setIsWelcomeOpen(false);
  };

  const handleNavigation = (item) => {
    setActiveNavItem(item);
    setIsCartOpen(false);
  };

  const openCart = () => {
    setActiveNavItem("keranjang");
    setIsCartOpen(true);
  };

  const filterTabs = [
    { label: "Semua", value: "Semua" },
    { label: "Top 10 SPK", value: "Sangat Direkomendasikan (Top 10)" },
    { label: "Direkomendasikan", value: "Direkomendasikan" },
    { label: "Pilihan Standar", value: "Pilihan Standar" },
  ];

  return (
    <div className="app-shell min-h-screen bg-[#FAF6F0] text-[#3B2312] relative pb-24">
      {isWelcomeOpen && (
        <div
          className="welcome-screen"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-title"
        >
          <div className="welcome-pattern" aria-hidden="true" />
          <div className="welcome-content">
            <div className="welcome-emblem" aria-hidden="true">
              <span>✦</span>
            </div>
            <span className="welcome-kicker">e-Batik Safiranaila</span>
            <h2 id="welcome-title">
              <span>Selamat datang di</span>
              Safiranaila Batik
              <b aria-hidden="true">✨</b>
            </h2>
            <p>Temukan koleksi terbaik dan selamat berbelanja.</p>
            <button
              type="button"
              onClick={handleCloseWelcome}
              className="welcome-enter"
            >
              Masuk ke Toko
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      )}

      {/* Navbar Cokelat Sogan Gelap */}
      <header className="desktop-nav sticky top-0 z-30">
        <nav className="h-12 bg-[#3B2312] text-white px-5 flex items-center justify-between gap-7 border-b border-[#5C3A21]">
          <a
            href="#beranda"
            className="site-brand"
            aria-label="e-Batik Safiranaila Batik, beranda"
            onClick={() => handleNavigation("beranda")}
          >
            <span className="site-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" fill="none">
                <circle cx="20" cy="20" r="18" />
                <circle cx="20" cy="20" r="13.5" />
                <path d="M20 7.5c2.4 4.1 2.4 6.7 0 8-2.4-1.3-2.4-3.9 0-8Zm0 25c-2.4-4.1-2.4-6.7 0-8 2.4 1.3 2.4 3.9 0 8Zm12.5-12.5c-4.1 2.4-6.7 2.4-8 0 1.3-2.4 3.9-2.4 8 0Zm-25 0c4.1-2.4 6.7-2.4 8 0-1.3 2.4-3.9 2.4-8 0Z" />
                <path d="m20 13.5 2.1 4.4 4.4 2.1-4.4 2.1-2.1 4.4-2.1-4.4-4.4-2.1 4.4-2.1 2.1-4.4Z" />
                <circle cx="20" cy="20" r="2" />
              </svg>
            </span>
            <span className="site-brand-name">e-Batik</span>
            <span className="site-brand-tagline">
              Safiranaila Batik • Sistem Pemesanan & Estimasi Produksi
            </span>
          </a>
          <div className="desktop-nav-links flex items-center gap-7 text-xs font-medium text-[#EAD6BE]">
            <a
              href="#beranda"
              className={activeNavItem === "beranda" ? "nav-active" : ""}
              aria-current={
                activeNavItem === "beranda" ? "location" : undefined
              }
              onClick={() => handleNavigation("beranda")}
            >
              Beranda
            </a>
            <a
              href="#katalog-section"
              className={activeNavItem === "katalog" ? "nav-active" : ""}
              aria-current={
                activeNavItem === "katalog" ? "location" : undefined
              }
              onClick={() => handleNavigation("katalog")}
            >
              Katalog
            </a>
            <a
              href="#status-cuaca"
              className={activeNavItem === "cuaca" ? "nav-active" : ""}
              aria-current={activeNavItem === "cuaca" ? "location" : undefined}
              onClick={() => handleNavigation("cuaca")}
            >
              Status Cuaca
            </a>
            <button
              type="button"
              onClick={openCart}
              className={`cart-nav-button${activeNavItem === "keranjang" ? " nav-active" : ""}`}
              aria-expanded={isCartOpen}
            >
              Keranjang
              {cartCount > 0 && <span>{cartCount}</span>}
            </button>
          </div>
          <details className="admin-account-menu">
            <summary aria-label="Menu login pengelola" title="Login pengelola">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.7-3.7 3.2-5.5 7-5.5s6.3 1.8 7 5.5" />
              </svg>
            </summary>
            <div className="admin-account-dropdown">
              <a href="/admin">Login Pengelola</a>
            </div>
          </details>
        </nav>
      </header>

      <section id="beranda" className="hero-landing">
        <div className="hero-seal" aria-hidden="true">
          ✦
        </div>
        <span className="eyebrow">◉ Batik cap khas Pamekasan, Madura</span>
        <h1>
          BATIK CAP <em>PAMEKASAN</em>
        </h1>
        <p>
          Temukan keindahan batik cap Pamekasan dari Safiranaila Batik. Motif
          khas Madura dibuat dengan teknik cap oleh perajin berpengalaman,
          dipadukan warna sogan yang kaya karakter untuk menemani berbagai momen
          istimewa.
        </p>
        <div className="hero-actions">
          <a
            href="#katalog-section"
            className="button-primary"
            onClick={() => handleNavigation("katalog")}
          >
            Lihat Katalog
          </a>
          <a
            href="#checkout-section"
            className="button-secondary"
            onClick={() => handleNavigation("cuaca")}
          >
            Pesan Sekarang
          </a>
        </div>
        <div className="hero-promises">
          <span>
            <b>✣</b> 53 Motif Batik Baku
          </span>
          <span>
            <b>♢</b> Rekomendasi SPK SAW
          </span>
          <span>
            <b>✦</b> Warna Sogan Pamekasan
          </span>
        </div>
      </section>

      <main className="main-content">
        <section id="about-section" className="about-section">
          <div className="section-heading">
            <span className="eyebrow">Artisan & Filosofi</span>
            <h2>Tentang Safiranaila Batik</h2>
          </div>
          <div className="artisan-artwork">
            <img
              src="/profil-perajin-batik.jpg"
              alt="Perajin sedang membuat batik cap di rumah produksi"
              className="artisan-photo"
            />
            <span className="artwork-caption">
              Proses Batik Cap · Pamekasan
            </span>
          </div>
          <div className="artisan-details">
            <p>
              <b>Pengelola Galeri</b>
              <span>Ibu Sofiya</span>
            </p>
            <p>
              <b>Spesialis Motif</b>
              <span>Batik cap khas Pamekasan, motif sogan dan Sekar Jagad</span>
            </p>
            <p>
              <b>Sentra Produksi</b>
              <span>Pamekasan, Pulau Madura, Jawa Timur</span>
            </p>
            <h3>Kenapa memilih e-Batik?</h3>
            <p className="about-copy">
              e-Batik menghadirkan batik cap khas Pamekasan dengan motif yang
              kaya karakter dan warna sogan yang menawan. Setiap kain dipilih
              dengan cermat dan dibuat oleh perajin berpengalaman untuk menjaga
              kualitas serta kenyamanan saat dikenakan.
            </p>
          </div>
        </section>

        <section id="katalog-section" className="catalog-section">
          <div className="section-heading catalog-section-heading">
            <div>
              <span className="eyebrow">
                01 • Katalog & Rekomendasi SPK SAW
              </span>
              <h2>Pilihan Motif Produksi Batik</h2>
            </div>
            <p>
              Menampilkan {filteredProducts.length} dari {products.length} motif
              batik baku yang diurutkan otomatis berdasarkan peringkat SPK SAW.
            </p>
          </div>

          <div className="catalog-toolbar flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  isBackendOnline ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span>
                {isBackendOnline
                  ? `Terhubung ke Server (${products.length} Motif)`
                  : "Mode Offline (Fallback)"}
              </span>
              <span className="opacity-50">|</span>
              <span>
                Antrean:{" "}
                <strong>Pelanggan #{isHydrated ? nextCustomerId : 1}</strong>
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari motif / kode (MTF)..."
                className="px-3 py-1.5 text-xs rounded-lg border border-[#D8C2A8] bg-white text-[#3B2312] focus:outline-none focus:border-[#8E653E]"
              />
              <div
                className="catalog-filters"
                aria-label="Filter rekomendasi SPK"
              >
                {filterTabs.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setFilterRekomendasi(tab.value)}
                    aria-pressed={filterRekomendasi === tab.value}
                    className={
                      filterRekomendasi === tab.value ? "filter-active" : ""
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="product-list">
            {filteredProducts.map((product, idx) => {
              const isSelected =
                selectedProduct?.id_produk === product.id_produk;
              const itemQuantity =
                cartItems.find(
                  (item) =>
                    String(item.id_produk) === String(product.id_produk),
                )?.quantity || 0;
              const isTop10 =
                product.rekomendasi_konsumen ===
                "Sangat Direkomendasikan (Top 10)";
              return (
                <article
                  key={product.id_produk}
                  className={`catalog-card ${isSelected ? "catalog-card-selected" : ""}`}
                >
                  <ProductArtwork
                    product={product}
                    index={idx}
                    isTop10={isTop10}
                  />
                  <div className="product-details">
                    <div className="product-heading">
                      <h3>{product.nama_produk}</h3>
                    </div>
                    {product.catalog_only ? (
                      <p className="product-catalog-note">
                        Data motif terdaftar. Harga, stok, dan informasi SPK
                        belum tersedia.
                      </p>
                    ) : (
                      <>
                        <p>{product.deskripsi}</p>
                        <div className="product-specs">
                          <div>
                            <span>Estimasi dasar</span>
                            <strong>
                              {Number(product.estimasi_hari) || 4} hari kerja
                            </strong>
                          </div>
                          <div>
                            <span>Skor SPK / Stok</span>
                            <strong>
                              {product.skor_spk != null
                                ? `${product.skor_spk.toFixed(3)} · `
                                : ""}
                              {product.stok} kain
                            </strong>
                          </div>
                        </div>
                        <div className="product-price-row">
                          <span>Harga per kain</span>
                          <strong>
                            Rp {Number(product.harga).toLocaleString("id-ID")}
                          </strong>
                        </div>
                        <div className="product-purchase-actions">
                          <button
                            type="button"
                            onClick={() => handleAddToCart(product)}
                            className="product-cart-button"
                            aria-label={`Tambahkan ${product.nama_produk} ke keranjang`}
                            title="Tambah ke Keranjang"
                          >
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            >
                              <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L22 8H6" />
                              <circle cx="10" cy="20" r="1" />
                              <circle cx="18" cy="20" r="1" />
                              <path d="M15 5v6m-3-3h6" />
                            </svg>
                          </button>
                          <div className="product-buy-action-group">
                            <button
                              type="button"
                              onClick={() => handleBuyNow(product)}
                              className="product-buy-now-button"
                            >
                              <strong>Beli sekarang</strong>
                              <span>Lanjut checkout · DP 50%</span>
                            </button>
                            <div
                              className="product-quantity-control"
                              aria-label={`Jumlah ${product.nama_produk} di keranjang`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  handleCartQuantityChange(
                                    product.id_produk,
                                    Number(itemQuantity) - 1,
                                  )
                                }
                                disabled={itemQuantity === 0}
                                aria-label={`Kurangi jumlah ${product.nama_produk}`}
                              >
                                −
                              </button>
                              <span aria-live="polite">{itemQuantity}</span>
                              <button
                                type="button"
                                onClick={() => handleAddToCart(product)}
                                aria-label={`Tambah jumlah ${product.nama_produk}`}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section id="checkout-section" className="checkout-section">
          <div className="section-heading estimate-section-heading">
            <span className="eyebrow">Integrasi Cuaca & Pemesanan</span>
            <h2>Estimasi Pengerjaan & Rincian DP 50%</h2>
            <p>
              Sesuaikan pilihan batik dan jumlah pesanan dengan kondisi cuaca
              terkini Pamekasan (+3 hari jika hujan).
            </p>
          </div>
          <WeatherCalculator
            id="status-cuaca"
            isPreOrder={isPreOrder}
            selectedWeather={weatherCondition}
            onWeatherChange={handleWeatherChange}
            products={products}
            selectedProduct={selectedProduct}
            onProductChange={handleEstimateProductChange}
            quantity={quantity}
            onQuantityChange={handleQuantityChange}
          />
          <CheckoutForm
            customerId={isHydrated ? nextCustomerId : 1}
            selectedProduct={selectedProduct}
            quantity={quantity}
            cartItems={cartItems}
            weatherCondition={weatherCondition}
            weatherAdjustmentDays={extraWeatherDays}
            estimatedDays={totalEstimatedDays}
            onOrderCompleted={handleOrderCompleted}
          />
        </section>
      </main>

      {/* Tombol Mengambang Gateway WhatsApp */}
      <a
        href={consultationWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="consultation-link fixed bottom-20 sm:bottom-5 right-4 sm:right-5 z-40 flex items-center gap-3 bg-white border border-[#EAD6BE] shadow-xl rounded-2xl px-4 py-2.5 hover:scale-[1.02] transition"
      >
        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-5 h-5 fill-current"
          >
            <path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.02L2 22l5.13-1.52A9.9 9.9 0 1 0 12.04 2Zm0 17.99a8.05 8.05 0 0 1-4.1-1.12l-.3-.18-3.05.9.92-2.97-.2-.31a8.08 8.08 0 1 1 6.73 3.68Zm4.43-6.05c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.21-1.44-1.35-1.68-.14-.24-.02-.37.1-.49.11-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.4-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.18 1.1.16 1.52.1.46-.07 1.43-.58 1.63-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
          </svg>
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
        <a
          href="#beranda"
          className={`mobile-nav-item${activeNavItem === "beranda" ? " nav-active" : ""}`}
          aria-current={activeNavItem === "beranda" ? "location" : undefined}
          onClick={() => handleNavigation("beranda")}
        >
          <span aria-hidden="true">⌂</span>Home
        </a>
        <a
          href="#katalog-section"
          className={`mobile-nav-item${activeNavItem === "katalog" ? " nav-active" : ""}`}
          aria-current={activeNavItem === "katalog" ? "location" : undefined}
          onClick={() => handleNavigation("katalog")}
        >
          <span aria-hidden="true">▦</span>Katalog
        </a>
        <a
          href="#status-cuaca"
          className={`mobile-nav-item${activeNavItem === "cuaca" ? " nav-active" : ""}`}
          aria-current={activeNavItem === "cuaca" ? "location" : undefined}
          onClick={() => handleNavigation("cuaca")}
        >
          <span aria-hidden="true">☼</span>Cuaca
        </a>
        <a
          href="#about-section"
          className={`mobile-nav-item${activeNavItem === "tentang" ? " nav-active" : ""}`}
          aria-current={activeNavItem === "tentang" ? "location" : undefined}
          onClick={() => handleNavigation("tentang")}
        >
          <span aria-hidden="true">◇</span>About
        </a>
        <button
          type="button"
          onClick={openCart}
          className={`mobile-nav-item relative${activeNavItem === "keranjang" ? " nav-active" : ""}`}
          aria-expanded={isCartOpen}
        >
          <span aria-hidden="true">🛒</span>Keranjang
          {cartCount > 0 && (
            <span className="cart-mobile-badge">{cartCount}</span>
          )}
        </button>
      </nav>

      {isCartOpen && (
        <div
          className="cart-overlay"
          role="presentation"
          onMouseDown={() => setIsCartOpen(false)}
        >
          <aside
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Keranjang pesanan"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="cart-drawer-header">
              <div>
                <span>Pesanan Anda</span>
                <h2>Keranjang Batik</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Tutup keranjang"
              >
                ×
              </button>
            </div>

            <div className="cart-items">
              {cartItems.length === 0 ? (
                <div className="cart-empty">
                  <span aria-hidden="true">🧺</span>
                  <p>Keranjang masih kosong</p>
                  <button type="button" onClick={() => setIsCartOpen(false)}>
                    Pilih dari katalog
                  </button>
                </div>
              ) : (
                cartItems.map((item) => (
                  <article className="cart-item" key={item.id_produk}>
                    <div>
                      <strong>{item.nama_produk}</strong>
                      <span>
                        {item.kode_motif} · {item.kategori}
                      </span>
                      <b>
                        Rp {Number(item.harga).toLocaleString("id-ID")} / kain
                      </b>
                    </div>
                    <div className="cart-item-actions">
                      <div className="cart-item-quantity">
                        <button
                          type="button"
                          onClick={() =>
                            handleCartQuantityChange(
                              item.id_produk,
                              Number(item.quantity || 1) - 1,
                            )
                          }
                          aria-label={`Kurangi ${item.nama_produk}`}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCartQuantityChange(
                              item.id_produk,
                              Number(item.quantity || 1) + 1,
                            )
                          }
                          aria-label={`Tambah ${item.nama_produk}`}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => handleRemoveFromCart(item.id_produk)}
                      >
                        Hapus
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="cart-drawer-footer">
                <div>
                  <span>Total Pesanan</span>
                  <strong>Rp {cartSubtotal.toLocaleString("id-ID")}</strong>
                </div>
                <div>
                  <span>DP 50%</span>
                  <strong>
                    Rp {Math.round(cartSubtotal * 0.5).toLocaleString("id-ID")}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    document
                      .getElementById("checkout-section")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Lanjut ke Checkout
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
