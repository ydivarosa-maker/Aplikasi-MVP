export default function AnalyticsChart({
  weatherCondition = "Cerah",
  baseDays = 4,
}) {
  const safeBaseDays = Number(baseDays) || 4;
  const weatherComparison = [
    {
      label: "Cerah",
      days: safeBaseDays,
      color: "bg-emerald-600",
      description: "Penjemuran optimal · waktu normal",
    },
    {
      label: "Berawan",
      days: safeBaseDays,
      color: "bg-amber-500",
      description: "Pengeringan terpantau · waktu normal",
    },
    {
      label: "Hujan",
      days: safeBaseDays + 3,
      color: "bg-red-600",
      description: "+3 hari penyesuaian musim hujan",
    },
  ];
  const maximumDays = Math.max(
    1,
    ...weatherComparison.map((item) => item.days),
  );

  return (
    <section
      id="grafik-section"
      className="analytics-card mx-auto max-w-6xl rounded-2xl border border-[#EAD6BE] bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#EAD6BE] pb-4">
        <div>
          <span className="rounded bg-[#3B2312] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#EAD6BE]">
            Informasi Pengerjaan
          </span>
          <h2 className="mt-2 text-lg font-extrabold text-[#3B2312]">
            Estimasi Hari Kerja Berdasarkan Cuaca
          </h2>
        </div>
        <p className="max-w-xs text-xs text-[#7A4F2E]">
          Estimasi waktu produksi menyesuaikan kondisi cuaca Pamekasan (+3 hari
          jika hujan).
        </p>
      </div>

      <div className="mt-5 space-y-4">
        {weatherComparison.map((item) => {
          const isSelected =
            String(weatherCondition).toLowerCase() === item.label.toLowerCase();
          const width = Math.min(
            100,
            Math.round((item.days / maximumDays) * 100),
          );
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex justify-between gap-3 text-xs">
                <span
                  className={`font-semibold ${isSelected ? "text-[#3B2312]" : "text-[#7A4F2E]"}`}
                >
                  {item.label} · {item.description}
                </span>
                <span className="font-extrabold text-[#3B2312]">
                  {item.days} hari kerja
                </span>
              </div>
              <div
                className="h-3.5 overflow-hidden rounded-full bg-[#EAD6BE]/60"
                aria-label={`${item.label}: ${item.days} hari kerja`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-[#7A4F2E]">
        Kondisi cuaca yang dipilih:{" "}
        <strong className="text-[#3B2312]">{weatherCondition}</strong>
      </p>
    </section>
  );
}