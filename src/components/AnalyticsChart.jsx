"use client";

export default function AnalyticsChart({ weatherCondition, baseDays }) {
  const weatherComparison = [
    {
      label: "Cerah",
      days: baseDays,
      color: "bg-emerald-600",
      desc: "Penjemuran optimal",
    },
    {
      label: "Berawan",
      days: baseDays + 2,
      color: "bg-amber-500",
      desc: "+2 hari pengeringan",
    },
    {
      label: "Hujan",
      days: baseDays + 5,
      color: "bg-red-600",
      desc: "+5 hari musim hujan",
    },
  ];

  const monthlyProduction = [
    { month: "Jul", ready: 28, po: 14 },
    { month: "Agu", ready: 35, po: 19 },
    { month: "Sep", ready: 30, po: 24 },
    { month: "Okt", ready: 42, po: 29 },
    { month: "Nov", ready: 45, po: 34 },
  ];

  const maxDays = baseDays + 6;

  return (
    <section
      id="grafik-section"
      className="analytics-card bg-white rounded-2xl border border-[#EAD6BE] shadow-sm p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAD6BE] pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#3B2312] text-[#EAD6BE]">
            Analitik Produksi & Cuaca
          </span>
          <h3 className="text-lg font-extrabold text-[#3B2312] mt-2">
            Grafik Dampak Cuaca & Tren Pesanan Batik
          </h3>
        </div>
        <p className="text-xs text-slate-600 max-w-xs">
          Visualisasi transparansi waktu pengeringan lilin malam dan volume
          pesanan B2B / B2C E-BATIK Pamekasan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Grafik 1: Simulasi Lead-Time Berdasarkan Cuaca */}
        <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#EAD6BE] space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#3B2312]">
              1. Grafik Estimasi Hari Kerja vs Cuaca
            </h4>
            <span className="text-[11px] font-semibold text-[#8E653E]">
              Aktif: {weatherCondition}
            </span>
          </div>

          <div className="space-y-3.5 pt-1">
            {weatherComparison.map((item) => {
              const widthPercent = Math.min(
                100,
                Math.round((item.days / maxDays) * 100),
              );
              const isSelected = weatherCondition === item.label;
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span
                      className={`font-bold ${
                        isSelected
                          ? "text-[#3B2312] underline"
                          : "text-slate-700"
                      }`}
                    >
                      {item.label} ({item.desc})
                    </span>
                    <span className="font-extrabold text-[#3B2312]">
                      {item.days} Hari
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-[#EAD6BE]/60 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Grafik 2: Grafik Batang Pesanan Ready Stock vs Pre-Order */}
        <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#EAD6BE] space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#3B2312]">
              2. Grafik Pesanan Kain (5 Bulan Terakhir)
            </h4>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-[#3B2312]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3B2312] inline-block" />
                Ready Stock
              </span>
              <span className="flex items-center gap-1 text-[#8E653E]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#A67C52] inline-block" />
                Pre-Order
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3 items-end h-36 pt-4 px-2 border-b border-[#EAD6BE]">
            {monthlyProduction.map((data) => (
              <div
                key={data.month}
                className="flex flex-col items-center gap-1.5 h-full justify-end"
              >
                <div className="flex items-end gap-1 h-24 w-full justify-center">
                  <div
                    title={`Ready Stock: ${data.ready} kain`}
                    className="w-3.5 bg-[#3B2312] rounded-t transition-all duration-500"
                    style={{ height: `${(data.ready / 50) * 100}%` }}
                  />
                  <div
                    title={`Pre-Order: ${data.po} kain`}
                    className="w-3.5 bg-[#A67C52] rounded-t transition-all duration-500"
                    style={{ height: `${(data.po / 50) * 100}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-[#3B2312]">
                  {data.month}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
