const ADMIN_WHATSAPP = "6285104017188";
const FILTERS = [
  { id: "all", label: "Semua Batik Cap" },
  { id: "classic", label: "Motif Klasik Sogan" },
  { id: "sekar", label: "Motif Sekar Jagad" },
  { id: "bundle", label: "Paket Seragam Kantor/Keluarga" },
];

const PRODUCTS = [
  {
    id: "megamendung-sogan",
    name: "Megamendung Sogan",
    category: "Motif Klasik Sogan",
    filter: "classic",
    price: 650000,
    leadTime: 12,
    style: "classic",
    description:
      "Batik cap bernuansa sogan dengan motif awan yang lembut dan berkarakter.",
  },
  {
    id: "parang-sogan",
    name: "Parang Sogan",
    category: "Motif Klasik Sogan",
    filter: "classic",
    price: 725000,
    leadTime: 14,
    style: "classic",
    description:
      "Motif parang klasik dalam warna bumi, cocok untuk acara resmi maupun harian.",
  },
  {
    id: "truntum-sogan",
    name: "Truntum Sogan",
    category: "Motif Klasik Sogan",
    filter: "classic",
    price: 690000,
    leadTime: 13,
    style: "classic",
    description:
      "Kain batik cap dengan detail truntum yang halus dan warna sogan hangat.",
  },
  {
    id: "sekar-jagad-pesisir",
    name: "Sekar Jagad Pesisir",
    category: "Motif Sekar Jagad",
    filter: "sekar",
    price: 780000,
    leadTime: 15,
    style: "sekar",
    description:
      "Perpaduan bidang motif Sekar Jagad dengan sentuhan warna khas Madura.",
  },
  {
    id: "sekar-jagad-kembang",
    name: "Sekar Jagad Kembang",
    category: "Motif Sekar Jagad",
    filter: "sekar",
    price: 850000,
    leadTime: 16,
    style: "sekar",
    description:
      "Motif floral Sekar Jagad dengan detail cap yang rapi dan penuh warna.",
  },
  {
    id: "paket-seragam-kantor",
    name: "Paket Seragam Kantor",
    category: "Paket Seragam Kantor",
    filter: "bundle",
    price: 4800000,
    leadTime: 18,
    style: "bundle",
    description:
      "Paket kain batik cap untuk kebutuhan seragam kerja bersama rekan kantor.",
  },
  {
    id: "paket-seragam-keluarga",
    name: "Paket Seragam Keluarga",
    category: "Paket Seragam Keluarga",
    filter: "bundle",
    price: 3200000,
    leadTime: 16,
    style: "bundle",
    description:
      "Paket motif senada untuk momen istimewa dan kebersamaan keluarga.",
  },
];

const state = {
  activeFilter: "all",
  selectedProductId: null,
  quantity: 1,
  simulateRain: false,
  menuOpen: false,
  whatsappUrl: "",
  customer: {
    name: "",
    phone: "",
    address: "",
  },
};

const app = document.getElementById("app");
let toastTimeout;

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getSelectedProduct() {
  return PRODUCTS.find((product) => product.id === state.selectedProductId) || null;
}

function getFilteredProducts() {
  if (state.activeFilter === "all") return PRODUCTS;
  return PRODUCTS.filter((product) => product.filter === state.activeFilter);
}

function element(tagName, attributes = {}, ...children) {
  const result = document.createElement(tagName);

  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    result.setAttribute(name, value === true ? "" : String(value));
  }

  const append = (child) => {
    if (Array.isArray(child)) {
      child.forEach(append);
    } else if (child instanceof Node) {
      result.append(child);
    } else if (child !== undefined && child !== null) {
      result.append(document.createTextNode(String(child)));
    }
  };
  children.forEach(append);

  return result;
}

function icon(name, className = "") {
  return element(
    "span",
    {
      class: `material-symbols-outlined${className ? ` ${className}` : ""}`,
      "aria-hidden": "true",
    },
    name,
  );
}

function renderFilters() {
  return FILTERS.map((filter) => {
    const active = state.activeFilter === filter.id;
    return element(
      "button",
      {
        class: `filter-button${active ? " is-active" : ""}`,
        type: "button",
        "data-filter": filter.id,
        "aria-pressed": String(active),
      },
      filter.label,
    );
  });
}

function renderProducts() {
  return getFilteredProducts().map((product) => {
    const selected = state.selectedProductId === product.id;
    return element(
      "article",
      { class: "product-card" },
      element(
        "div",
        { class: "product-art", "data-style": product.style },
        element("span", { class: "product-tag" }, product.category),
        element("h3", {}, product.name),
        element("p", {}, "Sentra Batik Cap Pamekasan · Madura"),
      ),
      element(
        "div",
        { class: "product-details" },
        element(
          "div",
          { class: "product-price-row" },
          element("span", { class: "product-category" }, product.category),
          element("strong", { class: "product-price" }, formatRupiah(product.price)),
        ),
        element("p", { class: "product-description" }, product.description),
        element(
          "button",
          {
            class: `product-select${selected ? " is-selected" : ""}`,
            type: "button",
            "data-action": "select-product",
            "data-product-id": product.id,
            "aria-pressed": String(selected),
          },
          icon(selected ? "check_circle" : "straighten"),
          selected ? "Terpilih · Hitung Estimasi" : "Pilih & Hitung Estimasi",
        ),
      ),
    );
  });
}

function renderSelectedProduct() {
  const product = getSelectedProduct();
  if (!product) {
    return element(
      "div",
      { class: "selected-product is-empty" },
      "Pilih motif atau paket dari katalog untuk mulai menghitung pesanan.",
    );
  }

  return element(
    "div",
    { class: "selected-product" },
    element(
      "div",
      { class: "selected-product-row" },
      element(
        "div",
        {},
        element("strong", {}, product.name),
        element(
          "span",
          {},
          `${product.category} · ${formatRupiah(product.price)} / kain atau paket`,
        ),
      ),
      element(
        "div",
        { class: "quantity-control", "aria-label": "Jumlah pesanan" },
        element(
          "button",
          { type: "button", "data-action": "quantity-down", "aria-label": "Kurangi jumlah" },
          icon("remove"),
        ),
        element("output", { "aria-live": "polite" }, state.quantity),
        element(
          "button",
          { type: "button", "data-action": "quantity-up", "aria-label": "Tambah jumlah" },
          icon("add"),
        ),
      ),
    ),
  );
}

function renderEstimateLine(label, value, className = "") {
  return element(
    "div",
    { class: `estimate-line${className ? ` ${className}` : ""}` },
    element("span", {}, label),
    element("strong", {}, value),
  );
}

function renderFormField(labelText, inputAttributes, value) {
  const tagName = inputAttributes.tagName || "input";
  delete inputAttributes.tagName;
  const input =
    tagName === "textarea"
      ? element(tagName, inputAttributes, value)
      : element(tagName, inputAttributes);
  return element(
    "div",
    { class: "form-field" },
    element("label", { for: inputAttributes.id }, labelText),
    input,
  );
}

function renderCalculator() {
  const product = getSelectedProduct();
  const subtotal = product ? product.price * state.quantity : 0;
  const deposit = Math.round(subtotal * 0.5);
  const balance = subtotal - deposit;
  const estimatedDays = product
    ? product.leadTime + (state.simulateRain ? 3 : 0)
    : 0;
  const checkoutForm = element(
    "form",
    { class: "checkout-form", id: "checkout-form" },
    renderFormField(
      "Nama lengkap",
      {
        id: "customer-name",
        name: "name",
        autocomplete: "name",
        placeholder: "Nama pemesan",
        required: true,
        value: state.customer.name,
      },
    ),
    renderFormField(
      "Nomor WhatsApp",
      {
        id: "customer-phone",
        name: "phone",
        type: "tel",
        inputmode: "tel",
        autocomplete: "tel",
        minlength: "9",
        maxlength: "20",
        placeholder: "Contoh: 081234567890",
        required: true,
        value: state.customer.phone,
      },
    ),
    renderFormField(
      "Alamat pengiriman",
      {
        tagName: "textarea",
        id: "customer-address",
        name: "address",
        autocomplete: "street-address",
        placeholder: "Alamat lengkap penerima",
        required: true,
      },
      state.customer.address,
    ),
    element(
      "div",
      { class: "price-summary", "aria-live": "polite" },
      renderEstimateLine("Jumlah", product ? `${state.quantity} kain/paket` : "—"),
      renderEstimateLine("Total harga", formatRupiah(subtotal)),
      renderEstimateLine("Wajib DP 50%", formatRupiah(deposit)),
      renderEstimateLine("Sisa pelunasan", formatRupiah(balance)),
    ),
    element(
      "button",
      { class: "whatsapp-button", type: "submit", disabled: !product },
      icon("chat"),
      "Lanjutkan Pesanan via WhatsApp",
    ),
    element(
      "a",
      {
        class: "checkout-retry",
        id: "wa-retry",
        href: state.whatsappUrl || "#",
        target: "_blank",
        rel: "noopener noreferrer",
        hidden: !state.whatsappUrl,
      },
      "Buka ulang ringkasan di WhatsApp",
    ),
  );

  return element(
    "section",
    { class: "calculator-section section", id: "estimasi" },
    element(
      "div",
      { class: "section-wrap" },
      element(
        "div",
        { class: "section-heading" },
        element(
          "div",
          {},
          element("span", { class: "eyebrow" }, "Rencana pesanan"),
          element("h2", {}, "Kalkulator Estimasi & DP 50%"),
        ),
        element(
          "p",
          {},
          "Hitung perkiraan waktu produksi dan uang muka sebelum mengirim pesanan ke pengelola.",
        ),
      ),
      element(
        "div",
        { class: "calculator-grid" },
        element(
          "article",
          { class: "calc-card" },
          element(
            "div",
            { class: "calc-card-title" },
            icon("schedule", "calc-card-icon"),
            element(
              "div",
              {},
              element("h3", {}, "Lead-time pengerjaan"),
              element(
                "p",
                {},
                "Sesuaikan simulasi cuaca untuk melihat tambahan waktu penjemuran.",
              ),
            ),
          ),
          renderSelectedProduct(),
          element(
            "div",
            { class: "weather-simulation" },
            element(
              "div",
              { class: "weather-simulation-copy" },
              element("strong", {}, "Simulasikan hujan di Pamekasan"),
              element(
                "span",
                {},
                state.simulateRain
                  ? "Hujan · tambahan 3 hari penjemuran"
                  : "Cerah berawan · tanpa tambahan hari",
              ),
            ),
            element("button", {
              class: "toggle",
              type: "button",
              role: "switch",
              "aria-checked": String(state.simulateRain),
              "aria-label": "Simulasikan cuaca hujan",
              "data-action": "toggle-rain",
            }),
          ),
          element(
            "div",
            { class: "estimate-list" },
            renderEstimateLine(
              "Estimasi dasar produksi",
              product ? `${product.leadTime} hari kerja` : "Pilih produk",
            ),
            renderEstimateLine(
              "Tambahan penjemuran",
              state.simulateRain && product ? "+3 hari" : "0 hari",
            ),
            renderEstimateLine(
              "Perkiraan waktu selesai",
              product ? `${estimatedDays} hari kerja` : "—",
              "total",
            ),
          ),
        ),
        element(
          "article",
          { class: "calc-card" },
          element(
            "div",
            { class: "calc-card-title" },
            icon("receipt_long", "calc-card-icon"),
            element(
              "div",
              {},
              element("h3", {}, "Checkout pemesanan"),
              element(
                "p",
                {},
                "Isi kontak Anda. Pesanan akan dibuka langsung ke WhatsApp pengelola.",
              ),
            ),
          ),
          checkoutForm,
        ),
      ),
    ),
  );
}

function renderBrand(name, caption, ariaLabel) {
  return element(
    "a",
    { class: "brand", href: "#beranda", "aria-label": ariaLabel },
    element(
      "span",
      { class: "brand-mark material-symbols-outlined", "aria-hidden": "true" },
      "flare",
    ),
    element(
      "span",
      { class: "brand-copy" },
      element("span", { class: "brand-name" }, name),
      element("span", { class: "brand-caption" }, caption),
    ),
  );
}

function renderHeader() {
  const nav = element(
    "nav",
    {
      class: `main-nav${state.menuOpen ? " is-open" : ""}`,
      id: "main-nav",
      "aria-label": "Navigasi utama",
    },
    element("a", { href: "#beranda", class: "is-active" }, "• Beranda"),
    element("a", { href: "#estimasi" }, "Estimasi Cuaca"),
    element("a", { href: "#katalog" }, "Katalog"),
    element("a", { href: "#status-cuaca" }, "Status Cuaca"),
  );

  return element(
    "header",
    { class: "site-header" },
    element(
      "div",
      { class: "header-inner" },
      nav,
    ),
  );
}

function renderHero() {
  const highlight = (symbol, title, description) =>
    element(
      "article",
      { class: "highlight-card" },
      icon(symbol),
      element("strong", {}, title),
      element("span", {}, description),
    );

  return element(
    "section",
    { class: "hero", id: "beranda" },
    element(
      "div",
      { class: "hero-inner" },
      element(
        "div",
        { class: "hero-content" },
        element(
          "span",
          { class: "eyebrow" },
          element("span", { class: "eyebrow-dot" }),
          " Sentra Batik Cap Pamekasan • Madura",
        ),
        element(
          "h1",
          {},
          "Warisan motif,",
          element("br"),
          element("em", {}, "kehangatan warna sogan."),
        ),
        element(
          "p",
          { class: "hero-copy" },
          "Kenali batik cap khas Pamekasan yang dibuat dengan ketelatenan perajin lokal. Pilih motif untuk menghitung estimasi produksi dan pesan dengan mudah.",
        ),
        element(
          "div",
          { class: "hero-actions" },
          element(
            "a",
            { class: "button-primary", href: "#katalog" },
            "Jelajahi koleksi",
            icon("arrow_downward"),
          ),
          element("a", { class: "button-secondary", href: "#tentang" }, "Cerita perajin"),
        ),
      ),
      element(
        "div",
        { class: "hero-highlights", "aria-label": "Keunggulan produksi" },
        highlight(
          "handyman",
          "Dibuat dengan teliti",
          "Teknik cap oleh perajin berpengalaman",
        ),
        highlight(
          "palette",
          "Motif Pamekasan",
          "Corak lokal dengan sentuhan warna sogan",
        ),
        highlight(
          "local_shipping",
          "Pesan dengan mudah",
          "Konfirmasi pesanan langsung via WhatsApp",
        ),
      ),
    ),
  );
}

function renderCatalog() {
  const products = getFilteredProducts();
  return element(
    "section",
    { class: "catalog-section section", id: "katalog" },
    element(
      "div",
      { class: "section-wrap" },
      element(
        "div",
        { class: "section-heading" },
        element(
          "div",
          {},
          element("span", { class: "eyebrow" }, "Koleksi pilihan"),
          element("h2", {}, "Katalog Batik Cap"),
        ),
        element(
          "p",
          {},
          "Pilih kain batik atau paket seragam, lalu hitung perkiraan biaya dan waktu pengerjaannya.",
        ),
      ),
      element(
        "div",
        { class: "catalog-toolbar" },
        element("span", { class: "catalog-note" }, `${products.length} koleksi ditampilkan`),
        element(
          "div",
          { class: "filter-list", role: "group", "aria-label": "Filter katalog" },
          renderFilters(),
        ),
      ),
      element("div", { class: "product-grid" }, renderProducts()),
      element(
        "p",
        { class: "price-disclaimer" },
        "Catatan: harga dan estimasi pada katalog ini merupakan data contoh. Sesuaikan daftar produk di app.js dengan harga resmi sebelum dipublikasikan.",
      ),
    ),
  );
}

function renderAbout() {
  const fact = (label, value) =>
    element(
      "div",
      { class: "artisan-fact" },
      element("span", {}, label),
      element("strong", {}, value),
    );
  const consultationMessage =
    "Halo Bu Sofiya, saya ingin berkonsultasi mengenai batik cap Pamekasan.";

  return element(
    "section",
    { class: "about-section section", id: "tentang" },
    element(
      "div",
      { class: "section-wrap about-grid" },
      element(
        "div",
        { class: "artisan-photo-wrap" },
        element("img", {
          src: "../profil-perajin-batik.jpg",
          alt: "Proses pembuatan batik cap di rumah produksi Pamekasan",
          loading: "lazy",
        }),
        element(
          "span",
          { class: "photo-caption" },
          "Proses Batik Cap · Pamekasan, Madura",
        ),
      ),
      element(
        "div",
        { class: "about-copy" },
        element("span", { class: "eyebrow" }, "Artisan & filosofi"),
        element("h2", {}, "Tentang e-Batik Pamekasan"),
        element(
          "p",
          {},
          "Setiap kain membawa cerita tentang ketelatenan, budaya, dan kehangatan masyarakat Madura. Safiranaila Batik menghadirkan batik cap yang dibuat dengan perhatian pada detail motif dan kenyamanan kain.",
        ),
        element(
          "div",
          { class: "artisan-facts" },
          fact("Pengelola galeri", "Ibu Sofiya"),
          fact("Sentra produksi", "Pamekasan, Pulau Madura"),
          fact("Spesialisasi", "Batik cap khas Madura"),
          fact("Motif pilihan", "Sogan & Sekar Jagad"),
        ),
        element(
          "a",
          {
            class: "consultation-link",
            href: `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(consultationMessage)}`,
            target: "_blank",
            rel: "noopener noreferrer",
          },
          icon("forum"),
          "Konsultasi via WhatsApp",
        ),
      ),
    ),
  );
}

function renderFooter() {
  return element(
    "footer",
    { class: "site-footer" },
    element(
      "div",
      { class: "section-wrap footer-inner" },
      renderBrand(
        "e-Batik Pamekasan",
        "Safiranaila Batik · Madura",
        "e-Batik Pamekasan",
      ),
      element(
        "span",
        { class: "footer-copy" },
        "Batik cap Pamekasan, dibuat dengan sepenuh hati.",
      ),
      element(
        "div",
        { class: "footer-links" },
        element("a", { href: "#katalog" }, "Katalog"),
        element("a", { href: "#estimasi" }, "Kalkulator"),
        element("a", { href: "#tentang" }, "Tentang"),
      ),
    ),
  );
}

function renderApp() {
  const main = element(
    "main",
    { class: "page-main" },
    renderHero(),
    renderCatalog(),
    renderCalculator(),
    renderAbout(),
  );
  const toast = element("div", {
    class: "toast",
    id: "toast",
    role: "status",
    "aria-live": "polite",
  });
  app.replaceChildren(renderHeader(), main, renderFooter(), toast);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(
    () => toast.classList.remove("is-visible"),
    3200,
  );
}

function clearWhatsAppLink() {
  state.whatsappUrl = "";
  const link = document.getElementById("wa-retry");
  if (!link) return;
  link.hidden = true;
  link.href = "#";
}

function selectProduct(productId) {
  if (!PRODUCTS.some((product) => product.id === productId)) return;
  clearWhatsAppLink();
  state.selectedProductId = productId;
  state.quantity = 1;
  renderApp();
  document.getElementById("estimasi")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return `62${digits}`;
}

function buildWhatsAppMessage() {
  const product = getSelectedProduct();
  const total = product.price * state.quantity;
  const deposit = Math.round(total * 0.5);
  const remaining = total - deposit;
  const extraDays = state.simulateRain ? 3 : 0;
  const estimate = product.leadTime + extraDays;

  return [
    "*PESANAN BATIK CAP - e-BATIK PAMEKASAN*",
    "----------------------------------",
    `Nama: ${state.customer.name.trim()}`,
    `WhatsApp pelanggan: ${state.customer.phone.trim()}`,
    `Alamat pengiriman: ${state.customer.address.trim()}`,
    `Produk: ${product.name} (${product.category})`,
    `Jumlah: ${state.quantity}`,
    `Cuaca: ${state.simulateRain ? "Simulasi hujan (+3 hari)" : "Cerah berawan"}`,
    `Estimasi pengerjaan: ${estimate} hari kerja`,
    `Total harga: ${formatRupiah(total)}`,
    `DP 50%: ${formatRupiah(deposit)}`,
    `Sisa pelunasan: ${formatRupiah(remaining)}`,
    "----------------------------------",
    "Halo Bu Sofiya, saya ingin memesan batik cap ini. Mohon konfirmasi pesanan dan informasi pembayaran DP.",
  ].join("\n");
}

app.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.filter) {
    state.activeFilter = button.dataset.filter;
    renderApp();
    return;
  }

  switch (button.dataset.action) {
    case "select-product":
      selectProduct(button.dataset.productId);
      break;
    case "quantity-down":
      clearWhatsAppLink();
      state.quantity = Math.max(1, state.quantity - 1);
      renderApp();
      break;
    case "quantity-up":
      clearWhatsAppLink();
      state.quantity += 1;
      renderApp();
      break;
    case "toggle-rain":
      clearWhatsAppLink();
      state.simulateRain = !state.simulateRain;
      renderApp();
      break;
    case "toggle-menu":
      state.menuOpen = !state.menuOpen;
      renderApp();
      break;
    default:
      break;
  }
});

app.addEventListener("input", (event) => {
  const field = event.target.dataset.field || event.target.name;
  if (Object.hasOwn(state.customer, field)) {
    clearWhatsAppLink();
    state.customer[field] = event.target.value;
  }
});

app.addEventListener("click", (event) => {
  const navLink = event.target.closest(".main-nav a");
  if (!navLink) return;
  state.menuOpen = false;
  document.getElementById("main-nav")?.classList.remove("is-open");
  const menuButton = app.querySelector('[data-action="toggle-menu"]');
  menuButton?.setAttribute("aria-expanded", "false");
  menuButton?.setAttribute("aria-label", "Buka menu");
  const menuIcon = menuButton?.querySelector(".material-symbols-outlined");
  if (menuIcon) menuIcon.textContent = "menu";
});

app.addEventListener("submit", (event) => {
  if (event.target.id !== "checkout-form") return;
  event.preventDefault();
  if (!getSelectedProduct()) {
    showToast("Pilih motif atau paket dari katalog terlebih dahulu.");
    return;
  }

  const formData = new FormData(event.target);
  state.customer = {
    name: String(formData.get("name") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    address: String(formData.get("address") || "").trim(),
  };
  if (!state.customer.name || !state.customer.phone || !state.customer.address) {
    event.target.reportValidity();
    return;
  }
  if (!/^\d{10,15}$/.test(normalizePhone(state.customer.phone))) {
    showToast("Masukkan nomor WhatsApp yang valid, termasuk kode negara atau awalan 0.");
    document.getElementById("customer-phone")?.focus();
    return;
  }

  const message = encodeURIComponent(buildWhatsAppMessage());
  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${message}`;
  state.whatsappUrl = whatsappUrl;
  renderApp();
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  showToast("Ringkasan pesanan siap. Jika WhatsApp tidak terbuka, gunakan tautan di formulir.");
});

renderApp();