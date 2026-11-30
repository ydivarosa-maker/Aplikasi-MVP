"use client";

import { useState } from "react";
import {
  createCustomer,
  submitCheckoutOrder,
  fetchWhatsAppGatewayLink,
} from "../services/batikApi";
import { saveLocalOrder } from "../lib/localStore";

export default function CheckoutForm({
  customerId,
  selectedProduct,
  quantity,
  cartItems = [],
  weatherCondition,
  weatherAdjustmentDays = 0,
  estimatedDays,
  onOrderCompleted,
}) {
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [waUrl, setWaUrl] = useState("");

  // Nomor tujuan penerima pesanan (Pengelola e-Batik): 085935019673
  const ADMIN_WA_NUMBER = "6285935019673";

  const normalizedCartItems =
    cartItems.length > 0
      ? cartItems
      : selectedProduct
        ? [{ ...selectedProduct, quantity }]
        : [];
  const subtotal = normalizedCartItems.reduce(
    (total, item) =>
      total + Number(item.harga || 0) * Number(item.quantity || 0),
    0,
  );
  const dp50Amount = Math.round(subtotal * 0.5);
  const sisaPelunasan = subtotal - dp50Amount;

  const formatRupiah = (num) =>
    "Rp " + Number(num || 0).toLocaleString("id-ID");

  const buildDirectWaLink = (orderId = "", registeredCustomerId = customerId) => {
    const headerOrder = orderId ? `*ID Pesanan:* #${orderId}\n` : "";

    const itemText = normalizedCartItems
      .map(
        (item) =>
          `• ${item.nama_produk} (${item.status_stok}) — ${item.quantity} kain × ${formatRupiah(item.harga)}`,
      )
      .join("\n");
    const text =
      `*PESANAN BARU - SAFIRANAILA BATIK PAMEKASAN*\n` +
      `----------------------------------\n` +
      headerOrder +
      `*ID Pelanggan:* #${registeredCustomerId}\n` +
      `*Nama Pelanggan:* ${customerName}\n` +
      `*Alamat Kirim:* ${address}\n\n` +
      `*Keranjang Pesanan:*\n${itemText}\n\n` +
      `*Kondisi Cuaca:* ${weatherCondition} (Estimasi ${estimatedDays} Hari Kerja)\n` +
      `*Total Harga:* ${formatRupiah(subtotal)}\n` +
      `*Wajib DP 50%:* ${formatRupiah(dp50Amount)}\n` +
      `*Sisa Pelunasan:* ${formatRupiah(sisaPelunasan)}\n` +
      `----------------------------------\n` +
      `Halo Bu Sofiya (Safiranaila Batik), saya *${customerName}* ingin memesan batik cap di atas. Mohon info rekening transfer DP 50%.`;

    // Dikirim dari HP/WA Pelanggan menuju nomor Pengelola (6285935019673)
    return `https://api.whatsapp.com/send?phone=${ADMIN_WA_NUMBER}&text=${encodeURIComponent(
      text,
    )}`;
  };

  const handleCheckoutAndOpenWA = async (e) => {
    e.preventDefault();
    if (normalizedCartItems.length === 0 || !customerName.trim()) return;

    setIsSubmitting(true);
    const fallbackOrderId = `SB-${Date.now()}`;
    let orderId = fallbackOrderId;
    let registeredCustomerId = null;
    let finalWaLink = buildDirectWaLink(orderId);
    let backendSaved = false;
    let savedDpAmount = dp50Amount;
    let storageError = false;
    let apiError = "";
    try {
      const customerRes = await createCustomer({
        nama_pelanggan: customerName.trim(),
        jenis_pembeli: "B2C",
        no_wa: null,
        alamat: address.trim(),
      });
      const customerRecord =
        customerRes?.data?.pelanggan ??
        customerRes?.data ??
        customerRes?.pelanggan ??
        customerRes;
      const customerIdFromApi = Number(
        customerRecord?.id_pelanggan ??
          customerRecord?.id ??
          customerRecord?.customer_id,
      );
      if (!Number.isInteger(customerIdFromApi) || customerIdFromApi <= 0) {
        throw new Error(
          "Backend tidak mengembalikan ID pelanggan yang diperlukan untuk checkout.",
        );
      }
      registeredCustomerId = customerIdFromApi;
      finalWaLink = buildDirectWaLink(orderId, registeredCustomerId);

      const checkoutRes = await submitCheckoutOrder({
        id_pelanggan: registeredCustomerId,
        kondisi_cuaca:
          weatherCondition.toLowerCase() === "hujan" ? "hujan" : "cerah",
        items: normalizedCartItems.map((item) => ({
          id_produk: Number(item.id_produk),
          jumlah: Number(item.quantity),
        })),
      });
      const checkoutRecord =
        checkoutRes?.data?.pesanan ??
        checkoutRes?.data ??
        checkoutRes?.pesanan ??
        checkoutRes;
      const returnedOrderId =
        checkoutRecord?.id_pesanan ?? checkoutRecord?.id ?? null;
      if (returnedOrderId !== null) orderId = String(returnedOrderId);
      else {
        apiError =
          "Checkout tersimpan, tetapi respons backend tidak menyertakan ID pesanan.";
      }
      savedDpAmount = Number(
        checkoutRecord?.nominal_dp ?? checkoutRecord?.dp_50 ?? dp50Amount,
      );
      backendSaved = true;

      if (returnedOrderId !== null) {
        finalWaLink = buildDirectWaLink(orderId, registeredCustomerId);
        try {
          const waRes = await fetchWhatsAppGatewayLink(orderId);
          const backendUrl =
            waRes?.whatsapp_url ??
            waRes?.data?.whatsapp_url ??
            waRes?.link ??
            waRes?.url;
          if (typeof backendUrl === "string") {
            const parsedUrl = new URL(backendUrl);
            if (
              parsedUrl.protocol === "https:" &&
              ["wa.me", "api.whatsapp.com"].includes(parsedUrl.hostname)
            ) {
              finalWaLink = parsedUrl.toString();
            }
          }
        } catch (error) {
          apiError = `Pesanan tersimpan, tetapi tautan WhatsApp API gagal dibuat: ${error.message}`;
        }
      }
    } catch (error) {
      apiError = error.message || "Checkout backend gagal.";
      finalWaLink = buildDirectWaLink(orderId, registeredCustomerId || customerId);
    }

    try {
      saveLocalOrder({
        id_pesanan: orderId,
        id_pelanggan: registeredCustomerId || customerId,
        nama_pelanggan: customerName.trim(),
        whatsapp: "",
        alamat: address.trim(),
        id_produk: normalizedCartItems[0].id_produk,
        nama_produk: normalizedCartItems[0].nama_produk,
        status_stok: normalizedCartItems[0].status_stok,
        jumlah: Number(normalizedCartItems[0].quantity),
        harga_satuan: Number(normalizedCartItems[0].harga),
        total_harga: subtotal,
        items: normalizedCartItems,
        nominal_dp: savedDpAmount,
        kondisi_cuaca: weatherCondition,
        estimasi_hari: estimatedDays,
        status_pembayaran: "Belum DP",
        status_pengerjaan: "Menunggu Konfirmasi",
        dibuat_pada: new Date().toISOString(),
        tersimpan_backend: backendSaved,
      });
    } catch {
      storageError = true;
    }

    setOrderResult({
      id_pesanan: orderId,
      id_pelanggan_tercatat: registeredCustomerId || customerId,
      dp_50: savedDpAmount,
      estimasi_hari: estimatedDays,
      mode: backendSaved ? "Tersimpan ke Database" : "Tersimpan Lokal",
      local_saved: !storageError,
      api_error: apiError,
    });
    setWaUrl(finalWaLink);
    setIsSubmitting(false);
    window.open(finalWaLink, "_blank", "noopener,noreferrer");
    setCustomerName("");
    setAddress("");
    if (onOrderCompleted) onOrderCompleted();
  };

  return (
    <aside className="checkout-card estimate-summary rounded-2xl border border-[#EAD6BE] bg-white p-5 shadow-sm sm:p-6">
      <div>
        <p className="estimate-summary-label">Ringkasan Jadwal Produksi</p>
        <h3 className="estimate-summary-title">
          Estimasi Selesai:{" "}
          {selectedProduct ? `${estimatedDays} Hari Kerja` : "Pilih Batik"}
        </h3>
        <span className="estimate-weather-badge">
          <span aria-hidden="true">
            {weatherCondition === "Hujan"
              ? "☂"
              : weatherCondition === "Berawan"
                ? "☁"
                : "☀"}
          </span>
          {selectedProduct?.status_stok === "Ready Stock"
            ? "Ready stock · siap dikemas"
            : weatherAdjustmentDays > 0
              ? `+${weatherAdjustmentDays} hari penyesuaian cuaca ${weatherCondition.toLowerCase()}`
              : "Cuaca cerah · waktu pengerjaan normal"}
        </span>
      </div>

      <div className="estimate-cost-panel">
        <div className="estimate-cost-total">
          <span>Total Estimasi Biaya</span>
          <strong>{formatRupiah(subtotal)}</strong>
        </div>
        <div className="estimate-dp-panel">
          <div>
            <strong>Kewajiban Uang Muka (DP 50%)</strong>
            <p>
              Produksi dimulai setelah konfirmasi pembayaran DP 50%.
            </p>
          </div>
          <strong className="estimate-dp-value">{formatRupiah(dp50Amount)}</strong>
        </div>
        <div className="estimate-cost-remaining">
          <span>Sisa Pelunasan (Saat Barang Siap Kirim)</span>
          <strong>{formatRupiah(sisaPelunasan)}</strong>
        </div>
        {normalizedCartItems.length > 0 && (
          <div className="estimate-cart-summary">
            {normalizedCartItems.map((item) => (
              <p key={item.id_produk} className="estimate-product-summary">
                {item.nama_produk} · {item.quantity} kain ×{" "}
                {formatRupiah(item.harga)}
              </p>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleCheckoutAndOpenWA} className="estimate-customer-form">
        <h4>Detail Pemesan</h4>
        <div className="grid grid-cols-[5.5rem_1fr] gap-2.5">
          <label className="estimate-field">
            <span>ID Pelanggan</span>
            <input
              type="text"
              readOnly
              value={`#${customerId}`}
              title="ID pelanggan otomatis"
              className="estimate-readonly"
            />
          </label>
          <label className="estimate-field">
            <span>Nama Lengkap *</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Nama pemesan"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
            />
          </label>
        </div>
        <label className="estimate-field">
          <span>Alamat Pengiriman *</span>
          <textarea
            required
            rows={2}
            placeholder="Alamat lengkap pengiriman"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={normalizedCartItems.length === 0 || isSubmitting}
          className="estimate-submit-button"
        >
          {isSubmitting
            ? "Mengarahkan ke WhatsApp..."
            : "Kirim Pesanan ke WhatsApp"}
        </button>
      </form>

      {orderResult && waUrl && (
        <div
          role="status"
          className="mt-4 space-y-1.5 rounded-xl border border-[#EAD6BE] bg-[#FAF6F0] p-3.5 text-xs"
        >
          <p className="font-bold text-[#3B2312]">
            Pesanan Pelanggan #{orderResult.id_pelanggan_tercatat} (
            {orderResult.id_pesanan}) Dicatat!
          </p>
          <p className="text-[#5C3A21]">
            {orderResult.local_saved
              ? `Status: ${orderResult.mode}. Pesanan tersimpan untuk pengelola.`
              : "Pesanan tidak dapat disimpan di browser ini. Pastikan pesan WhatsApp berhasil terkirim."}
          </p>
          {orderResult.api_error && (
            <p className="text-[#8E653E]">
              Sinkronisasi backend: {orderResult.api_error}
            </p>
          )}
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block font-bold text-[#5C3A21] underline"
          >
            Buka ulang chat WhatsApp pengelola →
          </a>
        </div>
      )}
    </aside>
  );
}
