"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  fetchAnalyticsSummary,
  fetchCustomers,
  fetchSalesFacts,
} from "../../services/batikApi";

const money = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

function formatBulan(ym) {
  const [year, month] = String(ym || "").split("-");
  if (!year || !month) return ym || "-";
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
}

export default function DasborBIPage() {
  const [summary, setSummary] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [salesFacts, setSalesFacts] = useState([]);
  const [selectedBulan, setSelectedBulan] = useState("");
  const [selectedKategori, setSelectedKategori] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const [summaryRes, customerList, salesList] = await Promise.all([
        fetchAnalyticsSummary(),
        fetchCustomers(),
        fetchSalesFacts(),
      ]);
      setSummary(summaryRes);
      setCustomers(customerList);
      setSalesFacts(salesList);
    } catch (error) {
      setErrorMsg(
        error.message ||
        "Gagal memuat data analitik. Pastikan server FastAPI (port 8000) aktif.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleFilterSales = async (nextBulan, nextKategori) => {
    setSelectedBulan(nextBulan);
    setSelectedKategori(nextKategori);
    try {
      const filtered = await fetchSalesFacts({
        bulan: nextBulan || undefined,
        kategori: nextKategori || undefined,
      });
      setSalesFacts(filtered);
    } catch (error) {
      setErrorMsg(error.message);
    }
  };

  const kpi = summary?.kpi || {};
  const trenBulanan = summary?.tren_bulanan || [];
  const performaKategori = summary?.performa_kategori || [];
  const topSpk = summary?.top_5_rekomendasi_spk || [];

  const maxMonthlyOmzet = Math.max(
    1,
    ...trenBulanan.map((item) => Number(item.total_omzet_rp || 0)),
  );
  const totalKategoriOmzet = Math.max(
    1,
    performaKategori.reduce(
      (acc, item) => acc + Number(item.total_omzet_rp || 0),
      0,
    ),
  );

  const rfmSummary = ["Klaster 1", "Klaster 2", "Klaster 3"].map((klaster) => {
    const members = customers.filter((c) => c.klaster_rfm === klaster);
    return { klaster, count: members.length, members };
  });
  const unclusteredCount = customers.filter((c) => !c.klaster_rfm).length;

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#3B2312] flex flex-col">
      {/* Top Bar Navigasi Cokelat Sogan */}
      <header className="min-h-14 bg-[#3B2312] text-white px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-0.5 rounded bg-[#A67C52] text-[11px] font-bold uppercase tracking-wider">
            BI &amp; SPK SAW
          </span>
          <h1 className="font-bold text-sm">
            Dasbor Analitik e-Batik — Safiranaila Batik
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href="/admin"
            className="px-3 py-1.5 rounded-lg border border-[#EAD6BE]/40 text-[#EAD6BE] hover:bg-[#5C3A21] font-semibold transition"
          >
            Dashboard Admin
          </Link>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg bg-[#A67C52] hover:bg-[#8E653E] text-white font-bold transition"
          >
            ← Kembali ke Web Utama
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
              Business Intelligence · Star Schema MySQL
            </p>
            <h2 className="text-2xl font-black">
              Ringkasan Performa Penjualan, SPK SAW &amp; RFM
            </h2>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={isLoading}
            className="rounded-xl border border-[#EAD6BE] bg-white px-4 py-2 text-xs font-bold text-[#3B2312] hover:bg-[#F5EBE0] transition"
          >
            {isLoading ? "Memuat..." : "↻ Muat Ulang Data"}
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        {/* 1. KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Total Omzet", money(kpi.total_omzet_rp)],
            [
              "Total Potong Terjual",
              `${Number(kpi.total_potong || 0).toLocaleString("id-ID")} ptg`,
            ],
            ["Total Order Aktif", kpi.total_order ?? 0],
            ["Katalog Motif Baku", `${kpi.total_motif ?? 53} motif`],
            ["Total Pelanggan", kpi.total_pelanggan ?? customers.length],
          ].map(([label, value]) => (
            <article
              key={label}
              className="rounded-2xl border border-[#EAD6BE] bg-white p-4 shadow-sm"
            >
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8E653E]">
                {label}
              </p>
              <p className="mt-2 text-xl font-black text-[#3B2312]">{value}</p>
            </article>
          ))}
        </section>

        {/* 2. Tren Bulanan & Performa Kategori */}
        <section className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
                  Tren Penjualan
                </p>
                <h3 className="text-lg font-extrabold">Omzet per Bulan</h3>
              </div>
              <span className="text-xs text-[#7A4F2E]">
                {trenBulanan.length} periode
              </span>
            </div>

            {trenBulanan.length === 0 ? (
              <p className="mt-6 text-sm text-[#7A4F2E]">
                Belum ada data tren bulanan.
              </p>
            ) : (
              <div
                className="mt-5 grid h-52 items-end gap-2.5 border-b border-[#EAD6BE] px-1"
                style={{
                  gridTemplateColumns: `repeat(${trenBulanan.length}, minmax(0, 1fr))`,
                }}
              >
                {trenBulanan.map((row) => {
                  const omzet = Number(row.total_omzet_rp || 0);
                  const pct = Math.max(8, (omzet / maxMonthlyOmzet) * 100);
                  return (
                    <div
                      key={row.bulan}
                      className="flex h-full flex-col items-center justify-end gap-1.5"
                    >
                      <span className="text-[10px] font-semibold text-[#7A4F2E] text-center">
                        {(omzet / 1_000_000).toFixed(1)} jt
                      </span>
                      <div
                        title={`${row.bulan}: ${money(omzet)} (${row.total_potong} potong, ${row.jumlah_order} order)`}
                        className="w-full max-w-12 rounded-t-lg bg-[#A67C52] hover:bg-[#8E653E] transition-all"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[11px] font-bold">
                        {formatBulan(row.bulan)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </article>

          <article className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
              Kontribusi Kategori
            </p>
            <h3 className="text-lg font-extrabold">
              Performa 6 Kategori Motif
            </h3>
            <div className="mt-4 space-y-3">
              {performaKategori.map((kat) => {
                const omzet = Number(kat.total_omzet_rp || 0);
                const share = (omzet / totalKategoriOmzet) * 100;
                return (
                  <div key={kat.kategori_motif} className="space-y-1">
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="font-bold text-[#3B2312]">
                        {kat.kategori_motif}{" "}
                        <span className="font-normal text-[#7A4F2E]">
                          ({kat.total_potong} ptg)
                        </span>
                      </span>
                      <span className="font-bold text-[#5C3A21]">
                        {money(omzet)} ({share.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#F5EBE0]">
                      <div
                        className="h-full rounded-full bg-[#5C3A21]"
                        style={{ width: `${Math.max(2, share)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        {/* 3. Top 5 SPK SAW & Segmentasi RFM */}
        <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <article className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
              Sistem Pendukung Keputusan (Metode SAW)
            </p>
            <h3 className="text-lg font-extrabold">
              Top 5 Motif Rekomendasi Konsumen
            </h3>
            <div className="mt-4 divide-y divide-[#F5EBE0]">
              {topSpk.map((item) => (
                <div
                  key={item.id_produk}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#3B2312] truncate">
                      #{item.peringkat_spk} [{item.kode_motif}]{" "}
                      {item.nama_motif}
                    </p>
                    <p className="text-xs text-[#7A4F2E]">
                      {item.kategori_motif} · Estimasi{" "}
                      {item.estimasi_dasar_hari} hari · Terjual{" "}
                      {item.total_potong_terjual} ptg (
                      {money(item.total_omzet_rp)})
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#3B2312] px-3 py-1 text-xs font-extrabold text-[#EAD6BE]">
                    Vi = {Number(item.skor_spk).toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
              Business Analytics (K-Means RFM)
            </p>
            <h3 className="text-lg font-extrabold">Segmentasi Pelanggan</h3>
            <div className="mt-4 space-y-3">
              {rfmSummary.map(({ klaster, count, members }) => (
                <div
                  key={klaster}
                  className="rounded-xl border border-[#EAD6BE] bg-[#FAF6F0] p-3"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-[#3B2312]">
                      {klaster}
                    </strong>
                    <span className="rounded-full bg-[#A67C52] px-2.5 py-0.5 text-xs font-bold text-white">
                      {count} pelanggan
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#7A4F2E]">
                    {members.map((m) => m.nama_pelanggan).join(", ") || "—"}
                  </p>
                </div>
              ))}
              {unclusteredCount > 0 && (
                <p className="text-xs text-[#7A4F2E]">
                  + {unclusteredCount} pelanggan baru (B2C/web) menunggu
                  pembaruan klaster RFM.
                </p>
              )}
            </div>
          </article>
        </section>

        {/* 4. Tabel Star Schema (v_fact_penjualan) */}
        <section className="rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#A67C52]">
                Tabel Fakta Penjualan (v_fact_penjualan)
              </p>
              <h3 className="text-lg font-extrabold">
                Riwayat Transaksi Detail ({salesFacts.length} baris)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter bulan"
                value={selectedBulan}
                onChange={(e) =>
                  handleFilterSales(e.target.value, selectedKategori)
                }
                className="rounded-lg border border-[#EAD6BE] bg-[#FAF6F0] px-3 py-1.5"
              >
                <option value="">Semua Bulan</option>
                {trenBulanan.map((b) => (
                  <option key={b.bulan} value={b.bulan}>
                    {b.bulan}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter kategori"
                value={selectedKategori}
                onChange={(e) =>
                  handleFilterSales(selectedBulan, e.target.value)
                }
                className="rounded-lg border border-[#EAD6BE] bg-[#FAF6F0] px-3 py-1.5"
              >
                <option value="">Semua Kategori</option>
                {performaKategori.map((k) => (
                  <option key={k.kategori_motif} value={k.kategori_motif}>
                    {k.kategori_motif}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-[#EAD6BE]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#3B2312] text-[#EAD6BE]">
                <tr>
                  <th className="px-3 py-2.5">Kode TRX</th>
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="px-3 py-2.5">Pelanggan</th>
                  <th className="px-3 py-2.5">Motif</th>
                  <th className="px-3 py-2.5 text-right">Potong</th>
                  <th className="px-3 py-2.5 text-right">Total (Rp)</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EBE0]">
                {salesFacts.map((row) => (
                  <tr key={row.kode_transaksi} className="hover:bg-[#FAF6F0]">
                    <td className="px-3 py-2 font-mono font-semibold">
                      {row.kode_transaksi}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-semibold">
                        {row.nama_pelanggan}
                      </span>
                      {row.klaster_rfm && (
                        <span className="ml-1.5 rounded bg-[#F5EBE0] px-1.5 py-0.5 text-[10px] text-[#7A4F2E]">
                          {row.klaster_rfm}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 max-w-xs truncate">
                      [{row.kode_motif}] {row.nama_motif}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {row.jumlah_potong}
                    </td>
                    <td className="px-3 py-2 text-right font-bold">
                      {money(row.total_nilai_rp)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="rounded-full bg-[#FAF6F0] border border-[#EAD6BE] px-2 py-0.5 text-[10px] font-bold">
                        {row.status_pesanan}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}