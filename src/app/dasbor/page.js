"use client";

import Link from "next/link";

export default function DasborBIPage() {
  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      {/* Top Bar Navigasi Cokelat Sogan */}
      <header className="h-14 bg-[#3B2312] text-white px-5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-0.5 rounded bg-[#A67C52] text-[11px] font-bold uppercase tracking-wider">
            BI &amp; SPK SAW
          </span>
          <h1 className="font-bold text-sm">
            Dasbor Analitik e-Batik — Safiranaila Batik
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <a
            href="http://localhost:8501"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#5C3A21] hover:bg-[#7A4F2E] text-[#EAD6BE] font-semibold transition"
          >
            Buka Layar Penuh ↗
          </a>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg bg-[#A67C52] hover:bg-[#8E653E] text-white font-bold transition"
          >
            ← Kembali ke Web Utama
          </Link>
        </div>
      </header>

      {/* Area Tampilan Dasbor Streamlit */}
      <main className="flex-1 relative">
        <iframe
          src="http://localhost:8501/?embed=true"
          title="Dashboard BI e-Batik"
          className="w-full h-[calc(100vh-3.5rem)] border-0"
        />
      </main>
    </div>
  );
}
