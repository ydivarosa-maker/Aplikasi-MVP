"use client";

import { useCallback, useEffect, useState } from "react";

const PRODUCTION_STAGES = [
  "Pola & Malam",
  "Pewarnaan",
  "Pelorodan",
  "Jemur & QC",
];

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

function formatDayName(dateStr, index) {
  if (index === 0) return "Hari ini";
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString("id-ID", { weekday: "short" });
}

export default function WeatherCalculator({
  id,
  onWeatherChange,
  products = [],
  selectedProduct,
  onProductChange,
  quantity = 1,
  onQuantityChange,
}) {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [lastSynced, setLastSynced] = useState("");

  const fetchRealtimeWeather = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/weather", { cache: "no-store" });
      if (!response.ok) throw new Error("Gagal memuat data cuaca");
      const data = await response.json();

      setWeatherData(data);
      setLastSynced(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
      onWeatherChange?.(data.kondisiProduksi || "Cerah");
    } catch {
      setErrorMsg("Koneksi cuaca realtime terganggu. Menggunakan estimasi normal.");
      onWeatherChange?.("Cerah");
    } finally {
      setLoading(false);
    }
  }, [onWeatherChange]);

  useEffect(() => {
    fetchRealtimeWeather();
  }, [fetchRealtimeWeather]);

  const isHujan = weatherData?.kondisiProduksi === "Hujan";
  const cur = weatherData?.current;
  const daily = weatherData?.daily || [];

  return (
    <section
      id={id}
      className="weather-card estimate-options rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm sm:p-6"
      aria-label="Pilihan batik dan analisis cuaca realtime"
    >
      <div className="space-y-5">
        {/* 1. Pilihan Motif */}
        <div>
          <label htmlFor="estimate-product" className="estimate-label">
            1. Pilihan Motif Batik (53 Motif Baku)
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
                {product.kode_motif ? `[${product.kode_motif}] ` : ""}
                {product.nama_produk} ({formatRupiah(product.harga)} / kain ·
                dasar {product.estimasi_hari || 4} hari)
              </option>
            ))}
          </select>
        </div>

        {/* 2. Jumlah Pesanan */}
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

        {/* 3. Widget Cuaca Realtime (Ala Aplikasi Cuaca HP) */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="estimate-label mb-0">
              3. Analisis Cuaca Realtime · Pamekasan
            </h3>
            <button
              type="button"
              onClick={fetchRealtimeWeather}
              disabled={loading}
              className="text-xs font-bold text-[#8E653E] underline-offset-2 hover:underline disabled:opacity-50"
            >
              {loading ? "Menyegarkan..." : "↻ Perbarui"}
            </button>
          </div>

          {errorMsg && !weatherData ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              {errorMsg}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#5C3A21] bg-gradient-to-br from-[#3B2312] via-[#4E2F18] to-[#6B4223] text-white shadow-md">
              {/* Header Cuaca Saat Ini */}
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#EAD6BE]">
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>
                        {weatherData?.location || "Pamekasan, Madura"}
                      </span>
                      {lastSynced && (
                        <span className="opacity-70">· {lastSynced} WIB</span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-4xl leading-none" aria-hidden="true">
                        {loading ? "⏳" : cur?.icon || "⛅"}
                      </span>
                      <div>
                        <p className="text-3xl font-black tracking-tight leading-none">
                          {loading ? "--" : `${cur?.temp ?? 30}°C`}
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#EAD6BE]">
                          {loading
                            ? "Mengambil data satelit..."
                            : cur?.label || "Cerah Berawan"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Badge Dampak Produksi */}
                  <div
                    className={`rounded-xl px-3 py-1.5 text-right text-[11px] font-bold ${isHujan
                        ? "bg-amber-400/20 text-amber-200 border border-amber-300/40"
                        : "bg-emerald-400/20 text-emerald-200 border border-emerald-300/40"
                      }`}
                  >
                    <span className="block">
                      {isHujan ? "🌧️ Mode Hujan (+3 Hari)" : "☀️ Penjemuran Optimal"}
                    </span>
                    <span className="text-[10px] font-normal opacity-90">
                      {isHujan
                        ? "Penjemuran kain terhambat"
                        : "Estimasi pengerjaan normal"}
                    </span>
                  </div>
                </div>

                {/* Metrik Detail (Kelembapan, Peluang Hujan, Angin) */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-black/20 p-2.5 text-center text-xs">
                  <div>
                    <span className="block text-[10px] text-[#EAD6BE]/80">
                      Kelembapan
                    </span>
                    <strong className="font-bold">
                      {cur?.humidity ?? "--"}%
                    </strong>
                  </div>
                  <div className="border-x border-white/10">
                    <span className="block text-[10px] text-[#EAD6BE]/80">
                      Peluang Hujan
                    </span>
                    <strong className="font-bold">
                      {cur?.rainChance ?? "--"}%
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#EAD6BE]/80">
                      Angin
                    </span>
                    <strong className="font-bold">
                      {cur?.windSpeed ?? "--"} km/j
                    </strong>
                  </div>
                </div>
              </div>

              {/* Prakiraan 5 Hari ke Depan */}
              {daily.length > 0 && (
                <div className="border-t border-white/10 bg-black/15 px-3 py-3 sm:px-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#EAD6BE]/80">
                    Prakiraan 5 Hari Sentra Produksi
                  </p>
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {daily.map((day, idx) => (
                      <div
                        key={day.date}
                        className={`rounded-lg px-1.5 py-2 ${idx === 0 ? "bg-white/15" : "bg-white/5"
                          }`}
                      >
                        <span className="block text-[10px] font-bold text-[#EAD6BE]">
                          {formatDayName(day.date, idx)}
                        </span>
                        <span
                          className="my-1 block text-lg leading-none"
                          title={day.label}
                        >
                          {day.icon}
                        </span>
                        <span className="block text-[11px] font-extrabold">
                          {day.tempMax}°{" "}
                          <span className="font-normal opacity-65">
                            {day.tempMin}°
                          </span>
                        </span>
                        <span className="mt-0.5 block text-[9px] text-sky-200">
                          💧 {day.rainChance}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tahapan Produksi */}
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