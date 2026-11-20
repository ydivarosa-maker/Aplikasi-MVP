"use client";

import { useState } from "react";
import {
  submitCheckoutOrder,
  fetchWhatsAppGatewayLink,
} from "../services/batikApi";

export default function CheckoutForm({
  customerId,
  selectedProduct,
  onCancelSelection,
  quantity,
  onChangeQuantity,
  weatherCondition,
  estimatedDays,
  onOrderCompleted,
}) {
  const [customerName, setCustomerName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [waUrl, setWaUrl] = useState("");

  // Nomor tujuan penerima pesanan (Pengelola E-BATIK): 085935019673
  const ADMIN_WA_NUMBER = "6285935019673";

  const subtotal = selectedProduct ? selectedProduct.harga * quantity : 0;
  const dp50Amount = Math.round(subtotal * 0.5);
  const sisaPelunasan = subtotal - dp50Amount;

  const formatRupiah = (num) =>
    "Rp " + Number(num || 0).toLocaleString("id-ID");

  // Format nomor HP pelanggan (misal 0812... menjadi 62812...)
  const formatCustomerWa = (rawPhone) => {
    const digits = rawPhone.replace(/\D/g, "");
    if (digits.startsWith("0")) return "62" + digits.slice(1);
    if (digits.startsWith("62")) return digits;
    return "62" + digits;
  };

  const buildDirectWaLink = (orderId = "") => {
    const headerOrder = orderId ? `*ID Pesanan:* #${orderId}\n` : "";
    const customerIntlPhone = formatCustomerWa(whatsapp);

    const text =
      `*PESANAN BARU - E-BATIK PAMEKASAN*\n` +
      `----------------------------------\n` +
      headerOrder +
      `*ID Pelanggan:* #${customerId}\n` +
      `*Nama Pelanggan:* ${customerName}\n` +
      `*No. WA Pelanggan:* ${whatsapp} (https://wa.me/${customerIntlPhone})\n` +
      `*Alamat Kirim:* ${address}\n\n` +
      `*Produk:* ${selectedProduct.nama_produk} (${selectedProduct.status_stok})\n` +
      `*Jumlah:* ${quantity} Kain\n` +
      `*Kondisi Cuaca:* ${weatherCondition} (Estimasi ${estimatedDays} Hari Kerja)\n` +
      `*Total Harga:* ${formatRupiah(subtotal)}\n` +
      `*Wajib DP 50%:* ${formatRupiah(dp50Amount)}\n` +
      `*Sisa Pelunasan:* ${formatRupiah(sisaPelunasan)}\n` +
      `----------------------------------\n` +
      `Halo Bu Sofiya (E-BATIK), saya *${customerName}* ingin memesan batik cap di atas. Mohon info rekening transfer DP 50%.`;

    // Dikirim dari HP/WA Pelanggan menuju nomor Pengelola (6285935019673)
    return `https://api.whatsapp.com/send?phone=${ADMIN_WA_NUMBER}&text=${encodeURIComponent(
      text,
    )}`;
  };

  const handleCheckoutAndOpenWA = async (e) => {
    e.preventDefault();
    if (!selectedProduct || !customerName.trim() || !whatsapp.trim()) return;

    setIsSubmitting(true);
    let finalWaLink = buildDirectWaLink();

    try {
      const checkoutRes = await submitCheckoutOrder({
        id_pelanggan: Number(customerId),
        id_produk: Number(selectedProduct.id_produk),
        jumlah: Number(quantity),
        kondisi_cuaca: weatherCondition,
      });

      const createdId =
        checkoutRes.id_pesanan ?? checkoutRes.data?.id_pesanan ?? customerId;

      try {
        const waRes = await fetchWhatsAppGatewayLink(createdId);
        const backendUrl = waRes.whatsapp_url || waRes.link || waRes.url || "";
        if (backendUrl.includes("text=")) {
          const textParam = backendUrl.split("text=")[1];
          finalWaLink = `https://api.whatsapp.com/send?phone=${ADMIN_WA_NUMBER}&text=${textParam}`;
        } else {
          finalWaLink = buildDirectWaLink(createdId);
        }
      } catch {
        finalWaLink = buildDirectWaLink(createdId);
      }

      setOrderResult({
        id_pesanan: createdId,
        id_pelanggan_tercatat: customerId,
        dp_50: checkoutRes.nominal_dp ?? dp50Amount,
        estimasi_hari: checkoutRes.estimasi_hari ?? estimatedDays,
        mode: "Tersimpan ke Database",
      });
    } catch {
      const localId = "BS-" + Math.floor(1000 + Math.random() * 9000);
      finalWaLink = buildDirectWaLink(localId);
      setOrderResult({
        id_pesanan: localId,
        id_pelanggan_tercatat: customerId,
        dp_50: dp50Amount,
        estimasi_hari: estimatedDays,
        mode: "Mode Preview Lokal",
      });
    } finally {
      setWaUrl(finalWaLink);
      setIsSubmitting(false);

      // Membuka WhatsApp pada perangkat pelanggan untuk mengirim ke nomor pengelola (085935019673)
      window.open(finalWaLink, "_blank", "noopener,noreferrer");

      setCustomerName("");
      setWhatsapp("");
      setAddress("");
      if (onOrderCompleted) {
        onOrderCompleted();
      }
    }
  };

  return (
    <div className="checkout-card bg-white rounded-2xl border border-[#EAD6BE] shadow-sm p-5 space-y-5">
      {/* Keranjang Item Terpilih */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#3B2312]">
            Keranjang & Ringkasan Pesanan
          </h2>
          {selectedProduct && (
            <button
              type="button"
              onClick={onCancelSelection}
              className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
            >
              ✕ Batalkan Pilihan
            </button>
          )}
        </div>

        {!selectedProduct ? (
          <div className="p-4 rounded-xl bg-[#FAF6F0] border border-dashed border-[#EAD6BE] text-xs text-[#5C3A21] text-center">
            Belum ada kain dipilih. Klik <strong>+ Pilih Kain</strong> pada
            katalog untuk memesan.
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#EAD6BE] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span
                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1 ${
                  selectedProduct.status_stok === "Ready Stock"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {selectedProduct.status_stok}
              </span>
              <p className="text-xs font-bold text-[#3B2312] truncate">
                {selectedProduct.nama_produk}
              </p>
              <p className="text-xs text-[#5C3A21]">
                {formatRupiah(selectedProduct.harga)} / kain
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
                className="w-7 h-7 rounded-lg bg-white border border-[#EAD6BE] font-bold text-xs hover:bg-[#F5EBE0] cursor-pointer"
              >
                -
              </button>
              <span className="w-6 text-center text-xs font-bold">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(quantity + 1)}
                className="w-7 h-7 rounded-lg bg-white border border-[#EAD6BE] font-bold text-xs hover:bg-[#F5EBE0] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Kotak Informasi Wajib DP 50% */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
        <p className="font-bold">Informasi Pembayaran Wajib DP 50%</p>
        <p className="leading-relaxed text-amber-900">
          Sesuai ketentuan pengrajin E-BATIK, pemesanan diproses ke
          tahap <strong>Desain Pola & Pencantingan Lilin</strong> setelah{" "}
          <strong>DP 50%</strong> dikonfirmasi. Sisa 50% dibayar saat kain{" "}
          <strong>Siap Kirim</strong>.
        </p>
      </div>

      {/* Formulir Pemesanan */}
      <form onSubmit={handleCheckoutAndOpenWA} className="space-y-3.5">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-1">
            <label className="block text-xs font-semibold text-[#3B2312] mb-1">
              ID Pelanggan
            </label>
            <input
              type="text"
              readOnly
              value={`#${customerId}`}
              title="ID Pelanggan otomatis meneruskan setiap transaksi selesai"
              className={`w-full px-3 py-2 text-sm font-extrabold text-center border rounded-xl cursor-not-allowed ${
                selectedProduct
                  ? "bg-[#F5EBE0] border-[#A67C52] text-[#3B2312]"
                  : "bg-[#FAF6F0] border-[#EAD6BE] text-[#7A4F2E]"
              }`}
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-[#3B2312] mb-1">
              Nama Lengkap Pemesan *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Ny. Dewi Ratnasari"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm text-[#3B2312] bg-white border border-[#EAD6BE] rounded-xl focus:outline-none focus:border-[#A67C52]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B2312] mb-1">
            Nomor WhatsApp Pelanggan (Pengirim) *
          </label>
          <input
            type="tel"
            inputMode="numeric"
            required
            placeholder="Ketik nomor WA Anda, contoh: 081234567890"
            value={whatsapp}
            onChange={(e) =>
              setWhatsapp(e.target.value.replace(/[^0-9+]/g, ""))
            }
            className="w-full px-3.5 py-2 text-sm text-[#3B2312] bg-white border border-[#EAD6BE] rounded-xl focus:outline-none focus:border-[#A67C52]"
          />
          <span className="text-[11px] text-[#7A4F2E] mt-1 block">
            Pesanan akan dikirim dari WhatsApp Anda ke Pengelola
            (0859-3501-9673).
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B2312] mb-1">
            Alamat Pengiriman Lengkap *
          </label>
          <textarea
            required
            rows={2}
            placeholder="Jl. Raya Pamekasan, Madura, Jawa Timur"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3.5 py-2 text-sm text-[#3B2312] bg-white border border-[#EAD6BE] rounded-xl focus:outline-none focus:border-[#A67C52]"
          />
        </div>

        {/* Rincian Perhitungan DP 50% */}
        <div className="pt-3 border-t border-[#F5EBE0] space-y-1.5 text-xs">
          <div className="flex justify-between text-[#5C3A21]">
            <span>
              Total Harga Pesanan ({selectedProduct ? quantity : 0} Kain)
            </span>
            <span className="font-semibold">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Sisa Pelunasan (Saat Siap Kirim)</span>
            <span>{formatRupiah(sisaPelunasan)}</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-[#3B2312] pt-1">
            <span>Wajib DP 50% (Bayar Awal)</span>
            <span className="text-[#8E653E]">{formatRupiah(dp50Amount)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={!selectedProduct || isSubmitting}
          className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm transition cursor-pointer"
        >
          {isSubmitting
            ? "Mengarahkan ke WhatsApp..."
            : "Kirim Pesanan ke WhatsApp Pengelola"}
        </button>
      </form>

      {/* Notifikasi Pesanan Berhasil */}
      {orderResult && waUrl && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 text-xs">
          <p className="font-bold text-emerald-900">
            Pesanan Pelanggan #{orderResult.id_pelanggan_tercatat} (
            {orderResult.id_pesanan}) Dicatat!
          </p>
          <p className="text-emerald-800">
            Silakan pilih kain kembali di katalog untuk melayani pelanggan
            berikutnya.
          </p>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block font-bold text-emerald-700 underline"
          >
            Buka Ulang Chat WhatsApp Pengelola (0859-3501-9673) →
          </a>
        </div>
      )}
    </div>
  );
}
