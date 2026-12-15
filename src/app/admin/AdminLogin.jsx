"use client";

import { useState } from "react";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Login gagal. Periksa kembali kredensial.");
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Tidak dapat menghubungi server. Coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF6F0] px-4 py-12 text-[#3B2312]">
      <section className="mx-auto mt-8 max-w-md rounded-3xl border border-[#EAD6BE] bg-white p-7 shadow-xl sm:p-9">
        <a
          href="/"
          className="text-sm font-bold text-[#8E653E] hover:underline"
        >
          ← Kembali ke toko
        </a>
        <div className="mt-8">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#A67C52]">
            Safiranaila Batik
          </span>
          <h1 className="mt-2 text-3xl font-black">Login Pengelola</h1>
          <p className="mt-2 text-sm text-[#7A4F2E]">
            Masuk untuk mengelola produk, pesanan, dan pembayaran.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-sm font-semibold">
            Username atau email
            <input
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#EAD6BE] bg-[#FAF6F0] px-3.5 py-3 outline-none transition focus:border-[#A67C52] focus:ring-2 focus:ring-[#A67C52]/20"
            />
          </label>
          <label className="block text-sm font-semibold">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#EAD6BE] bg-[#FAF6F0] px-3.5 py-3 outline-none transition focus:border-[#A67C52] focus:ring-2 focus:ring-[#A67C52]/20"
            />
          </label>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#3B2312] px-4 py-3 font-bold text-white transition hover:bg-[#5C3A21] disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? "Memeriksa..." : "Masuk ke Dashboard"}
          </button>
        </form>

        <p className="mt-5 text-xs leading-relaxed text-[#7A4F2E]">
          Akses pengelola memerlukan kredensial yang dikonfigurasi di server.
        </p>
      </section>
    </main>
  );
}
