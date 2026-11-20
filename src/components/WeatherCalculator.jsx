"use client";

import { useEffect, useState, useCallback } from "react";

export default function WeatherCalculator({
  baseDays = 14,
  isPreOrder = true,
  selectedWeather = "Cerah",
  onWeatherChange,
}) {
  const [liveInfo, setLiveInfo] = useState({
    loading: true,
    temp: null,
    detectedCondition: null,
    updatedAt: "",
    isLive: false,
  });

  const weatherOptions = [
    {
      value: "Cerah",
      label: "Cerah",
      statusText: "Cerah (Optimal Jemur)",
      extraDays: 0,
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
    {
      value: "Berawan",
      label: "Berawan",
      statusText: "Mendung / Berawan",
      extraDays: 2,
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    },
    {
      value: "Hujan",
      label: "Hujan",
      statusText: "Musim Hujan (Jemur Lambat)",
      extraDays: 5,
      badgeClass: "bg-red-100 text-red-800 border-red-200",
    },
  ];

  // Ambil data cuaca real-time Pamekasan, Madura (-7.1568, 113.4746)
  const fetchLivePamekasanWeather = useCallback(async () => {
    setLiveInfo((prev) => ({ ...prev, loading: true }));
    try {
      const endpoint =
        "https://api.open-meteo.com/v1/forecast?latitude=-7.1568&longitude=113.4746&current=temperature_2m,weather_code&timezone=Asia%2FJakarta";

      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil cuaca");
      const data = await res.json();

      const code = Number(data?.current?.weather_code ?? 0);
      const temp = Math.round(Number(data?.current?.temperature_2m ?? 30));

      let mappedWeather = "Cerah";
      if (code >= 51) {
        mappedWeather = "Hujan";
      } else if (code >= 2) {
        mappedWeather = "Berawan";
      }

      const nowStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });

      setLiveInfo({
        loading: false,
        temp,
        detectedCondition: mappedWeather,
        updatedAt: nowStr,
        isLive: true,
      });

      if (onWeatherChange) {
        onWeatherChange(mappedWeather);
      }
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

  const current =
    weatherOptions.find((w) => w.value === selectedWeather) ||
    weatherOptions[0];

  const safeBaseDays = Number(baseDays) || 1;
  const appliedExtra = isPreOrder ? Number(current.extraDays) : 0;
  const totalDays = safeBaseDays + appliedExtra;

  return (
    <div className="weather-card p-4 rounded-2xl border border-[#EAD6BE] bg-[#FAF6F0] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-[#3B2312] text-sm">
            Kalkulator Lead-Time Cuaca Pamekasan
          </h3>
          <p className="text-[11px] text-[#7A4F2E] font-medium mt-0.5">
            {liveInfo.loading
              ? "Mendeteksi cuaca terkini Pamekasan..."
              : liveInfo.isLive
                ? `● Cuaca Live Pamekasan: ${liveInfo.temp}°C (${liveInfo.detectedCondition}) • ${liveInfo.updatedAt} WIB`
                : "Mode Manual (Pilih kondisi cuaca)"}
          </p>
        </div>

        <span
          className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${current.badgeClass}`}
        >
          {current.statusText}
        </span>
      </div>

      <p className="text-xs text-[#5C3A21] leading-relaxed">
        Pengeringan lilin malam dan fiksasi warna sogan memerlukan panas
        matahari. Kondisi cuaca disesuaikan otomatis dengan cuaca Pamekasan saat
        ini:
      </p>

      <div className="grid grid-cols-3 gap-2">
        {weatherOptions.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => onWeatherChange && onWeatherChange(item.value)}
            className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              selectedWeather === item.value
                ? "bg-[#A67C52] text-white border-[#A67C52] shadow-sm"
                : "bg-white text-[#3B2312] border-[#EAD6BE] hover:bg-[#F5EBE0]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="pt-2.5 border-t border-[#EAD6BE] flex items-center justify-between text-xs">
        <div className="space-y-0.5">
          <span className="text-[#5C3A21] block">
            {isPreOrder
              ? `Pengerjaan (${safeBaseDays} hr) + Cuaca (+${appliedExtra} hr):`
              : "Pesanan Ready Stock (Siap Kemas):"}
          </span>
          <button
            type="button"
            onClick={fetchLivePamekasanWeather}
            className="text-[11px] font-bold text-[#8E653E] hover:underline cursor-pointer"
          >
            ↻ Perbarui Cuaca Live
          </button>
        </div>

        <span className="font-extrabold text-[#3B2312] text-sm">
          {totalDays} Hari Kerja
        </span>
      </div>
    </div>
  );
}
