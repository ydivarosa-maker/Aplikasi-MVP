"use client";

import { useCallback, useEffect, useState } from "react";

const WEATHER_OPTIONS = [
  {
    value: "Cerah",
    label: "Cerah / Kemarau",
    detail: "Penjemuran optimal · waktu normal",
    icon: "☀",
    extraDays: 0,
  },
  {
    value: "Berawan",
    label: "Berawan",
    detail: "Pengeringan dapat bertambah hingga 2 hari",
    icon: "☁",
    extraDays: 2,
  },
  {
    value: "Hujan",
    label: "Hujan",
    detail: "Pengeringan dapat bertambah hingga 5 hari",
    icon: "☂",
    extraDays: 5,
  },
];

const PRODUCTION_STAGES = [
  "Pola & Malam",
  "Pewarnaan",
  "Pelorodan",
  "Jemur & QC",
];

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

export default function WeatherCalculator({
  id,
  isPreOrder = true,
  selectedWeather = "Cerah",
  onWeatherChange,
  products = [],
  selectedProduct,
  onProductChange,
  quantity = 1,
  onQuantityChange,
}) {
  const [liveInfo, setLiveInfo] = useState({
    loading: true,
    temp: null,
    detectedCondition: null,
    updatedAt: "",
    isLive: false,
  });

  const fetchLivePamekasanWeather = useCallback(async () => {
    setLiveInfo((previous) => ({ ...previous, loading: true }));
    try {
      const endpoint =
        "https://api.open-meteo.com/v1/forecast?latitude=-7.1568&longitude=113.4746&current=temperature_2m,weather_code&timezone=Asia%2FJakarta";
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) throw new Error("Gagal mengambil cuaca");
      const data = await response.json();

      const code = Number(data?.current?.weather_code ?? 0);
      const temp = Math.round(Number(data?.current?.temperature_2m ?? 30));
      const condition = code >= 51 ? "Hujan" : code >= 2 ? "Berawan" : "Cerah";
      const updatedAt = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });

      setLiveInfo({
        loading: false,
        temp,
        detectedCondition: condition,
        updatedAt,
        isLive: true,
      });
      onWeatherChange?.(condition);
    } catch {
      setLiveInfo({
        loading: false,
        temp: null,
        detectedCondition: null,
        updatedAt: "",
        isLive: false,
      });
    }
  }, [onWeatherChange]);

  useEffect(() => {
    fetchLivePamekasanWeather();
  }, [fetchLivePamekasanWeather]);

  return (
    <section
      id={id}
      className="weather-card estimate-options rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm sm:p-6"
      aria-label="Pilihan batik dan estimasi cuaca"
    >
      <div className="space-y-5">
        <div>
          <label
            htmlFor="estimate-product"
            className="estimate-label"
          >
            1. Pilihan Jenis Batik & Paket
          </label>
          <select
            id="estimate-product"
            value={selectedProduct ? String(selectedProduct.id_produk) : ""}
            onChange={(event) => onProductChange?.(event.target.value)}
            className="estimate-select"
          >
            <option value="">Pilih motif batik</option>
            {products.map((product) => (
              <option key={product.id_produk} value={String(product.id_produk)}>
                {product.nama_produk} ({formatRupiah(product.harga)} / kain ·
                dasar {product.estimasi_hari || 1} hari)
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="estimate-quantity" className="estimate-label mb-0">
              2. Jumlah Pesanan
            </label>
            <span className="text-xs text-[#8E653E]">Satuan: kain</span>
          </div>
          <div className="estimate-quantity">
            <button
              type="button"
              onClick={() => onQuantityChange?.(Math.max(1, quantity - 1))}
              aria-label="Kurangi jumlah kain"
              disabled={!selectedProduct}
            >
              −
            </button>
            <input
              id="estimate-quantity"
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) =>
                onQuantityChange?.(Math.max(1, Number(event.target.value) || 1))
              }
              disabled={!selectedProduct}
              aria-label="Jumlah kain yang dipesan"
            />
            <button
              type="button"
              onClick={() => onQuantityChange?.(quantity + 1)}
              aria-label="Tambah jumlah kain"
              disabled={!selectedProduct}
            >
              +
            </button>
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="estimate-label mb-0">
                3. Kondisi Cuaca Pamekasan
              </h3>
              <p className="mt-1 text-xs text-[#7A4F2E]">
                {liveInfo.loading
                  ? "Mendeteksi cuaca terkini..."
                  : liveInfo.isLive
                    ? `Cuaca live ${liveInfo.temp}°C · ${liveInfo.updatedAt} WIB`
                    : "Data cuaca live tidak tersedia · pilih kondisi secara manual"}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchLivePamekasanWeather}
              className="text-xs font-bold text-[#8E653E] underline-offset-2 hover:underline"
            >
              Perbarui cuaca
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {WEATHER_OPTIONS.map((option) => {
              const isSelected = selectedWeather === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onWeatherChange?.(option.value)}
                  className={`estimate-weather-option ${
                    isSelected ? "is-selected" : ""
                  }`}
                >
                  <span className="estimate-weather-icon" aria-hidden="true">
                    {option.icon}
                  </span>
                  <span>
                    <strong>{option.label}</strong>
                    <small>
                      {isPreOrder && option.extraDays > 0
                        ? `+${option.extraDays} hari penyesuaian · ${option.detail}`
                        : option.detail}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="estimate-stages">
          <p>Tahapan Produksi Transparan</p>
          <div className="estimate-stage-list">
            {PRODUCTION_STAGES.map((stage, index) => (
              <div className="estimate-stage" key={stage}>
                <span className={`stage-line stage-line-${index + 1}`} />
                <span>
                  {index + 1}. {stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
