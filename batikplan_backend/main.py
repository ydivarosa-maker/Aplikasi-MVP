import os
from fastapi import Depends, FastAPI, Header, HTTPException, Query
import hashlib
import hmac
import secrets
import urllib.parse
from datetime import datetime
from typing import List, Literal, Optional

import mysql.connector
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from mysql.connector import Error
from pydantic import BaseModel, Field

# =============================================================================
# 1. INISIALISASI APLIKASI FASTAPI & METADATA SWAGGER UI (OpenAPI 3.1.0)
# =============================================================================
app = FastAPI(
    title="BatikPlan Analytics REST API",
    description=(
        "Dokumentasi Layanan Backend SOA E-Commerce & Analitik UMKM Batik Safiranaila "
        "(Katalog 53 Motif Baku + Rekomendasi SPK SAW, Pelanggan B2B/B2C + RFM, "
        "Checkout Multi-Motif, Kalkulasi DP 50%, Penyesuaian Lead-Time Cuaca, "
        "WhatsApp Gateway, Autentikasi Admin MySQL, & Endpoint Analitik Star Schema)."
    ),
    version="2.2.0",
    contact={
        "name": "Murniati - Backend & API Developer",
    },
)

# =============================================================================
# 2. KONFIGURASI CORS (Akses dari Frontend React / Next.js / Vite)
# =============================================================================
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Mengizinkan semua origin sementara (aman selama pakai X-Admin-Key)
    allow_credentials=True,
    allow_methods=["*"], #mengizinkan semua tindakan 
    allow_headers=["*"],
)


# =============================================================================
# 3. FUNGSI KONEKSI DATABASE MYSQL LOKAL (XAMPP)
# =============================================================================
def get_db_connection():
    """
    Membuka koneksi ke database MySQL lokal di XAMPP (batikplan_db).
    """
    try:
        connection = mysql.connector.connect(
            host="localhost",
            user="root",          # User default XAMPP
            password="",          # Password default XAMPP (kosong)
            database="batikplan_db",
            port=3306,            # Port default MySQL XAMPP
        )
        if connection.is_connected():
            return connection
    except Error as e:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal terhubung ke database MySQL (XAMPP): {str(e)}",
        )
# =============================================================================
# 3B. PROTEKSI ENDPOINT SENSITIF (HEADER X-ADMIN-KEY)
# =============================================================================
ADMIN_API_KEY = os.getenv("ADMIN_API_KEY", "safiranaila-internal-key-2026")

def verify_admin_key(x_admin_key: Optional[str] = Header(default=None)):
    if not x_admin_key or not hmac.compare_digest(x_admin_key, ADMIN_API_KEY):
        raise HTTPException(
            status_code=403,
            detail="Akses ditolak: kunci autentikasi internal (X-Admin-Key) tidak valid.",
        )

# =============================================================================
# 4. HELPER ENKRIPSI PASSWORD & SKEMA VALIDASI REQUEST (PYDANTIC)
# =============================================================================
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000
    )
    return f"pbkdf2${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, salt, expected_hex = stored_hash.split("$")
        if algo != "pbkdf2":
            return False
        dk = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000
        )
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def ensure_default_admin(cursor, conn):
    """
    Membuat tabel admin_users otomatis jika belum ada, lalu mengisi akun default
    (admin / admin123) apabila tabel masih kosong.
    """
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS admin_users (
            id_admin INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(100) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            nama_lengkap VARCHAR(100) DEFAULT 'Pengelola Safiranaila Batik',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
        """
    )
    cursor.execute("SELECT COUNT(*) AS total FROM admin_users")
    row = cursor.fetchone()
    total = row["total"] if isinstance(row, dict) else row[0]
    if total == 0:
        cursor.execute(
            "INSERT INTO admin_users (username, password_hash, nama_lengkap) VALUES (%s, %s, %s)",
            ("admin", hash_password("admin123"), "Pengelola Safiranaila Batik"),
        )
        conn.commit()


class AdminLoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=255)


class AdminUpdateRequest(BaseModel):
    username_lama: str = Field(..., min_length=1, max_length=100)
    password_lama: str = Field(..., min_length=1, max_length=255)
    username_baru: str = Field(..., min_length=3, max_length=100)
    password_baru: str = Field(..., min_length=6, max_length=255)


class PelangganCreate(BaseModel):
    nama_pelanggan: str = Field(..., min_length=2, max_length=100)
    jenis_pembeli: Literal["B2B", "B2C"] = "B2C"
    no_wa: Optional[str] = Field(None, max_length=20)
    alamat: Optional[str] = None


class CheckoutItem(BaseModel):
    id_produk: int = Field(..., gt=0, description="ID Produk dari tabel produk (1-53)")
    jumlah: int = Field(..., gt=0, description="Jumlah potong kain yang dipesan")


class CheckoutRequest(BaseModel):
    id_pelanggan: int = Field(..., gt=0, description="ID Pelanggan dari tabel pelanggan")
    kondisi_cuaca: Literal["cerah", "hujan"] = Field(
        "cerah", description="Kondisi cuaca saat produksi ('cerah' atau 'hujan')"
    )
    catatan: Optional[str] = Field(None, max_length=255)
    items: List[CheckoutItem] = Field(
        ..., min_length=1, description="Daftar motif yang dipesan (mendukung multi-motif)"
    )


class UpdateStatusPesanan(BaseModel):
    status_pesanan: Literal["Menunggu DP", "Diproses", "Selesai", "Dibatalkan"]


# =============================================================================
# 5. ENDPOINT HEALTH CHECK
# =============================================================================
@app.get("/", tags=["Health Check"])
def health_check():
    """
    Memeriksa status aktif server FastAPI dan koneksi ke database MySQL.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT DATABASE();")
        db_name = cursor.fetchone()[0]
        return {
            "status": "success",
            "message": "Server FastAPI BatikPlan Analytics v2.2 (53 Motif Baku + Admin Auth MySQL) aktif!",
            "database_connected": db_name,
        }
    finally:
        cursor.close()
        conn.close()


# =============================================================================
# 6. ENDPOINT AUTENTIKASI ADMIN (MYSQL)
# =============================================================================
@app.post("/api/admin/login", tags=["Admin Auth"])
def admin_login(payload: AdminLoginRequest):
    """
    Memverifikasi login pengelola terhadap tabel admin_users di MySQL.
    Otomatis membuat akun default (admin / admin123) saat pertama kali dijalankan.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        ensure_default_admin(cursor, conn)
        cursor.execute(
            "SELECT id_admin, username, password_hash, nama_lengkap "
            "FROM admin_users WHERE LOWER(username) = LOWER(%s) LIMIT 1",
            (payload.username.strip(),),
        )
        user = cursor.fetchone()
        if not user or not verify_password(payload.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Username atau password salah.")
        return {
            "status": "success",
            "admin": {
                "id_admin": user["id_admin"],
                "username": user["username"],
                "nama_lengkap": user["nama_lengkap"],
            },
        }
    except HTTPException:
        raise
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal memproses login admin: {str(e)}")
    finally:
        cursor.close()
        conn.close()


@app.put("/api/admin/akun", tags=["Admin Auth"], dependencies=[Depends(verify_admin_key)])
def update_admin_account(payload: AdminUpdateRequest):
    """
    Mengubah username dan/atau password pengelola langsung di database MySQL.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        ensure_default_admin(cursor, conn)
        cursor.execute(
            "SELECT id_admin, password_hash FROM admin_users WHERE LOWER(username) = LOWER(%s) LIMIT 1",
            (payload.username_lama.strip(),),
        )
        user = cursor.fetchone()
        if not user or not verify_password(payload.password_lama, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Username atau password lama tidak cocok.")

        cursor.execute(
            "UPDATE admin_users SET username = %s, password_hash = %s WHERE id_admin = %s",
            (payload.username_baru.strip(), hash_password(payload.password_baru), user["id_admin"]),
        )
        conn.commit()
        return {
            "status": "success",
            "message": f"Akun admin berhasil diperbarui ke username '{payload.username_baru.strip()}'.",
        }
    except HTTPException:
        raise
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Gagal memperbarui akun admin: {str(e)}")
    finally:
        cursor.close()
        conn.close()


# =============================================================================
# 7. ENDPOINT KATALOG PRODUK & REKOMENDASI SPK SAW
# =============================================================================
@app.get("/api/produk", tags=["Katalog Produk"])
def get_semua_produk(
    kategori: Optional[str] = Query(None, description="Filter berdasarkan kategori_motif"),
    rekomendasi: Optional[
        Literal["Sangat Direkomendasikan (Top 10)", "Direkomendasikan", "Pilihan Standar"]
    ] = Query(None, description="Filter berdasarkan label rekomendasi SPK SAW"),
    search: Optional[str] = Query(None, description="Cari berdasarkan nama motif atau kode motif"),
    urutkan: Literal["id", "spk", "harga_asc", "harga_desc"] = Query(
        "id",
        description="Urutan data: 'id' (default), 'spk' (peringkat SPK terbaik), 'harga_asc', 'harga_desc'",
    ),
):
    """
    Mengambil daftar katalog 53 motif batik baku beserta skor & rekomendasi SPK SAW.
    Mendukung filter kategori, label rekomendasi, pencarian kata kunci, dan pengurutan.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        query = "SELECT * FROM produk WHERE 1=1"
        params = []

        if kategori:
            query += " AND kategori_motif = %s"
            params.append(kategori)
        if rekomendasi:
            query += " AND rekomendasi_konsumen = %s"
            params.append(rekomendasi)
        if search:
            query += " AND (nama_motif LIKE %s OR kode_motif LIKE %s)"
            like_val = f"%{search}%"
            params.extend([like_val, like_val])

        order_map = {
            "id": "id_produk ASC",
            "spk": "peringkat_spk ASC, id_produk ASC",
            "harga_asc": "harga ASC, id_produk ASC",
            "harga_desc": "harga DESC, id_produk ASC",
        }
        query += f" ORDER BY {order_map[urutkan]}"

        cursor.execute(query, tuple(params))
        produk_list = cursor.fetchall()

        for p in produk_list:
            if p.get("skor_spk") is not None:
                p["skor_spk"] = float(p["skor_spk"])

        return {
            "status": "success",
            "jumlah_data": len(produk_list),
            "data": produk_list,
        }
    except Error as e:
        raise HTTPException(
            status_code=500, detail=f"Terjadi kesalahan saat mengambil data produk: {str(e)}"
        )
    finally:
        cursor.close()
        conn.close()


@app.get("/api/produk/{id_produk}", tags=["Katalog Produk"])
def get_detail_produk(id_produk: int):
    """
    Mengambil detail lengkap satu motif batik beserta skor C1-C5 dan ringkasan penjualan historis.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        query = """
            SELECT
                p.*,
                v.frekuensi_transaksi,
                v.total_potong_terjual,
                v.total_omzet_rp
            FROM produk p
            LEFT JOIN v_ringkasan_motif v ON p.id_produk = v.id_produk
            WHERE p.id_produk = %s
        """
        cursor.execute(query, (id_produk,))
        produk = cursor.fetchone()

        if not produk:
            raise HTTPException(status_code=404, detail="Produk tidak ditemukan")

        if produk.get("skor_spk") is not None:
            produk["skor_spk"] = float(produk["skor_spk"])

        return {"status": "success", "data": produk}
    except HTTPException:
        raise
    except Error as e:
        raise HTTPException(
            status_code=500, detail=f"Gagal mengambil detail produk: {str(e)}"
        )
    finally:
        cursor.close()
        conn.close()


# =============================================================================
# 8. ENDPOINT PELANGGAN & SEGMENTASI RFM
# =============================================================================
@app.get("/api/pelanggan", tags=["Pelanggan"], dependencies=[Depends(verify_admin_key)])
def get_semua_pelanggan(
    jenis_pembeli: Optional[Literal["B2B", "B2C"]] = Query(None),
    klaster_rfm: Optional[str] = Query(None, description="Contoh: 'Klaster 1', 'Klaster 2', 'Klaster 3'"),
):
    """
    Mengambil daftar pelanggan beserta informasi klaster RFM.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        query = "SELECT * FROM pelanggan WHERE 1=1"
        params = []
        if jenis_pembeli:
            query += " AND jenis_pembeli = %s"
            params.append(jenis_pembeli)
        if klaster_rfm:
            query += " AND klaster_rfm = %s"
            params.append(klaster_rfm)
        query += " ORDER BY id_pelanggan ASC"

        cursor.execute(query, tuple(params))
        data = cursor.fetchall()
        return {"status": "success", "jumlah_data": len(data), "data": data}
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal mengambil data pelanggan: {str(e)}")
    finally:
        cursor.close()
        conn.close()


@app.post("/api/pelanggan", tags=["Pelanggan"])
def tambah_pelanggan(payload: PelangganCreate):
    """
    Mendaftarkan pelanggan baru (B2B atau B2C) dengan pembuatan kode_pelanggan otomatis.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT COALESCE(MAX(id_pelanggan), 0) + 1 AS next_id FROM pelanggan")
        next_id = cursor.fetchone()["next_id"]
        kode_pelanggan = f"CUST-{next_id:03d}"

        query = """
            INSERT INTO pelanggan (kode_pelanggan, nama_pelanggan, jenis_pembeli, no_wa, alamat)
            VALUES (%s, %s, %s, %s, %s)
        """
        cursor.execute(
            query,
            (kode_pelanggan, payload.nama_pelanggan, payload.jenis_pembeli, payload.no_wa, payload.alamat),
        )
        conn.commit()
        id_baru = cursor.lastrowid

        return {
            "status": "success",
            "message": "Pelanggan berhasil didaftarkan",
            "data": {
                "id_pelanggan": id_baru,
                "kode_pelanggan": kode_pelanggan,
                "nama_pelanggan": payload.nama_pelanggan,
                "jenis_pembeli": payload.jenis_pembeli,
            },
        }
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Gagal mendaftarkan pelanggan: {str(e)}")
    finally:
        cursor.close()
        conn.close()


# =============================================================================
# 9. ENDPOINT TRANSAKSI CHECKOUT MULTI-MOTIF (HEADER-DETAIL)
# =============================================================================
@app.post("/api/checkout", tags=["Transaksi"])
def buat_pesanan(request: CheckoutRequest):
    """
    Memproses checkout pesanan dengan dukungan multi-motif (header-detail).
    Otomatis mengecek & mengurangi stok, menghitung Wajib DP 50%, dan menambah +3 hari jika cuaca hujan.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # 1. Validasi pelanggan
        cursor.execute(
            "SELECT id_pelanggan, nama_pelanggan, jenis_pembeli FROM pelanggan WHERE id_pelanggan = %s",
            (request.id_pelanggan,),
        )
        pelanggan = cursor.fetchone()
        if not pelanggan:
            raise HTTPException(status_code=404, detail="Pelanggan tidak ditemukan")

        # 2. Validasi seluruh item motif, stok, dan hitung total
        detail_valid = []
        total_potong = 0
        total_harga = 0
        max_estimasi_dasar = 0

        for item in request.items:
            cursor.execute(
                "SELECT id_produk, kode_motif, nama_motif, harga, stok, estimasi_dasar_hari "
                "FROM produk WHERE id_produk = %s FOR UPDATE",
                (item.id_produk,),
            )
            produk = cursor.fetchone()
            if not produk:
                raise HTTPException(
                    status_code=404, detail=f"Produk dengan id_produk={item.id_produk} tidak ditemukan"
                )
            if produk["stok"] < item.jumlah:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Stok tidak mencukupi untuk '{produk['nama_motif']}' "
                        f"(tersedia: {produk['stok']}, diminta: {item.jumlah})"
                    ),
                )

            subtotal = int(produk["harga"]) * item.jumlah
            total_potong += item.jumlah
            total_harga += subtotal
            if produk["estimasi_dasar_hari"] > max_estimasi_dasar:
                max_estimasi_dasar = produk["estimasi_dasar_hari"]

            detail_valid.append(
                {
                    "id_produk": produk["id_produk"],
                    "kode_motif": produk["kode_motif"],
                    "nama_motif": produk["nama_motif"],
                    "jumlah": item.jumlah,
                    "harga_satuan": int(produk["harga"]),
                    "subtotal": subtotal,
                }
            )

        # 3. Kalkulasi Wajib DP 50% & Penyesuaian Cuaca (+3 hari jika hujan)
        wajib_dp = int(total_harga * 0.5)
        tambahan_hari_hujan = 3 if request.kondisi_cuaca == "hujan" else 0
        estimasi_selesai = max_estimasi_dasar + tambahan_hari_hujan

        # 4. Generate kode_order unik
        tahun = datetime.now().year
        cursor.execute("SELECT COALESCE(MAX(id_pesanan), 0) + 1 AS next_ord FROM pesanan")
        next_ord = cursor.fetchone()["next_ord"]
        kode_order = f"ORD-{tahun}-{next_ord:03d}"

        # 5. Simpan header ke tabel pesanan
        query_header = """
            INSERT INTO pesanan (
                kode_order, id_pelanggan, jenis_pembeli, total_potong, total_harga,
                wajib_dp, kondisi_cuaca, estimasi_selesai_hari, status_pesanan, catatan
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'Menunggu DP', %s)
        """
        cursor.execute(
            query_header,
            (
                kode_order,
                pelanggan["id_pelanggan"],
                pelanggan["jenis_pembeli"],
                total_potong,
                total_harga,
                wajib_dp,
                request.kondisi_cuaca,
                estimasi_selesai,
                request.catatan,
            ),
        )
        id_pesanan_baru = cursor.lastrowid

        # 6. Simpan rincian ke detail_pesanan & kurangi stok produk
        cursor.execute("SELECT COALESCE(MAX(id_detail), 0) AS max_det FROM detail_pesanan")
        next_det = cursor.fetchone()["max_det"]

        query_detail = """
            INSERT INTO detail_pesanan (
                kode_transaksi, id_pesanan, id_produk, jumlah, harga_satuan, subtotal
            )
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        for d in detail_valid:
            next_det += 1
            kode_trx = f"TRX-{tahun}-{next_det:03d}"
            d["kode_transaksi"] = kode_trx

            cursor.execute(
                query_detail,
                (
                    kode_trx,
                    id_pesanan_baru,
                    d["id_produk"],
                    d["jumlah"],
                    d["harga_satuan"],
                    d["subtotal"],
                ),
            )
            cursor.execute(
                "UPDATE produk SET stok = stok - %s WHERE id_produk = %s",
                (d["jumlah"], d["id_produk"]),
            )

        conn.commit()

        return {
            "status": "success",
            "message": "Pesanan berhasil diproses",
            "data_transaksi": {
                "id_pesanan": id_pesanan_baru,
                "kode_order": kode_order,
                "nama_pelanggan": pelanggan["nama_pelanggan"],
                "total_potong": total_potong,
                "total_harga": total_harga,
                "wajib_dp": wajib_dp,
                "kondisi_cuaca": request.kondisi_cuaca,
                "estimasi_selesai_hari": estimasi_selesai,
                "status_pesanan": "Menunggu DP",
                "items": detail_valid,
            },
        }
    except HTTPException:
        conn.rollback()
        raise
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Gagal memproses transaksi: {str(e)}")
    finally:
        cursor.close()
        conn.close()


@app.get("/api/pesanan", tags=["Transaksi"], dependencies=[Depends(verify_admin_key)])
def get_daftar_pesanan(
    status_pesanan: Optional[Literal["Menunggu DP", "Diproses", "Selesai", "Dibatalkan"]] = Query(None),
    limit: int = Query(50, ge=1, le=200),
):
    """
    Mengambil daftar riwayat pesanan (header) beserta nama, nomor WA, dan alamat pelanggan.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        query = """
            SELECT
                p.id_pesanan, p.kode_order, p.tanggal_pesan,
                pel.kode_pelanggan, pel.nama_pelanggan, pel.no_wa, pel.alamat,
                p.jenis_pembeli, p.total_potong, p.total_harga, p.wajib_dp,
                p.kondisi_cuaca, p.estimasi_selesai_hari, p.status_pesanan, p.catatan
            FROM pesanan p
            JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
            WHERE 1=1
        """
        params = []
        if status_pesanan:
            query += " AND p.status_pesanan = %s"
            params.append(status_pesanan)
        query += " ORDER BY p.tanggal_pesan DESC, p.id_pesanan DESC LIMIT %s"
        params.append(limit)

        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
        return {"status": "success", "jumlah_data": len(rows), "data": rows}
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal mengambil daftar pesanan: {str(e)}")
    finally:
        cursor.close()
        conn.close()


@app.get("/api/pesanan/{id_pesanan}", tags=["Transaksi"], dependencies=[Depends(verify_admin_key)])
def get_detail_pesanan(id_pesanan: int):
    """
    Mengambil detail lengkap satu pesanan beserta seluruh daftar item motif di dalamnya.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT p.*, pel.kode_pelanggan, pel.nama_pelanggan, pel.no_wa, pel.alamat
            FROM pesanan p
            JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
            WHERE p.id_pesanan = %s
            """,
            (id_pesanan,),
        )
        header = cursor.fetchone()
        if not header:
            raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")

        cursor.execute(
            """
            SELECT d.id_detail, d.kode_transaksi, d.id_produk,
                   pr.kode_motif, pr.nama_motif, pr.kategori_motif,
                   d.jumlah, d.harga_satuan, d.subtotal
            FROM detail_pesanan d
            JOIN produk pr ON d.id_produk = pr.id_produk
            WHERE d.id_pesanan = %s
            ORDER BY d.id_detail ASC
            """,
            (id_pesanan,),
        )
        header["items"] = cursor.fetchall()
        return {"status": "success", "data": header}
    except HTTPException:
        raise
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal mengambil detail pesanan: {str(e)}")
    finally:
        cursor.close()
        conn.close()


@app.patch("/api/pesanan/{id_pesanan}/status", tags=["Transaksi"], dependencies=[Depends(verify_admin_key)])
def update_status_pesanan(id_pesanan: int, payload: UpdateStatusPesanan):
    """
    Memperbarui status pesanan (Menunggu DP -> Diproses -> Selesai / Dibatalkan).
    Jika diubah ke 'Selesai', tanggal_selesai_aktual otomatis diisi tanggal hari ini.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT id_pesanan FROM pesanan WHERE id_pesanan = %s", (id_pesanan,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")

        if payload.status_pesanan == "Selesai":
            cursor.execute(
                "UPDATE pesanan SET status_pesanan = %s, tanggal_selesai_aktual = CURDATE() WHERE id_pesanan = %s",
                (payload.status_pesanan, id_pesanan),
            )
        else:
            cursor.execute(
                "UPDATE pesanan SET status_pesanan = %s WHERE id_pesanan = %s",
                (payload.status_pesanan, id_pesanan),
            )
        conn.commit()
        return {
            "status": "success",
            "message": f"Status pesanan #{id_pesanan} diperbarui menjadi '{payload.status_pesanan}'",
        }
    except HTTPException:
        raise
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Gagal memperbarui status pesanan: {str(e)}")
    finally:
        cursor.close()
        conn.close()


# =============================================================================
# 10. ENDPOINT INTEGRASI WHATSAPP GATEWAY (MULTI-MOTIF)
# =============================================================================
@app.get("/api/whatsapp/{id_pesanan}", tags=["Integrasi WhatsApp"])
def generate_wa_link(id_pesanan: int):
    """
    Menghasilkan tautan WhatsApp Gateway (wa.me) untuk pesanan multi-motif.
    Menggabungkan header pesanan, pelanggan, dan seluruh rincian motif dari detail_pesanan.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                p.id_pesanan, p.kode_order, pel.nama_pelanggan,
                p.total_potong, p.total_harga, p.wajib_dp,
                p.kondisi_cuaca, p.estimasi_selesai_hari
            FROM pesanan p
            JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
            WHERE p.id_pesanan = %s
            """,
            (id_pesanan,),
        )
        header = cursor.fetchone()
        if not header:
            raise HTTPException(status_code=404, detail="Data pesanan tidak ditemukan")

        cursor.execute(
            """
            SELECT pr.nama_motif, d.jumlah, d.subtotal
            FROM detail_pesanan d
            JOIN produk pr ON d.id_produk = pr.id_produk
            WHERE d.id_pesanan = %s
            ORDER BY d.id_detail ASC
            """,
            (id_pesanan,),
        )
        items = cursor.fetchall()

        daftar_item_teks = "\n".join(
            [
                f"  {idx}. {it['nama_motif']} ({it['jumlah']} pcs - Rp {it['subtotal']:,.0f})"
                for idx, it in enumerate(items, start=1)
            ]
        )

        pesan_teks = (
            f"Halo Admin BatikPlan,\n\n"
            f"Saya {header['nama_pelanggan']} ingin memproses pesanan *{header['kode_order']}*:\n"
            f"{daftar_item_teks}\n\n"
            f"- Total Jumlah: {header['total_potong']} pcs\n"
            f"- Total Harga: Rp {header['total_harga']:,.0f}\n"
            f"- Wajib DP (50%): Rp {header['wajib_dp']:,.0f}\n"
            f"- Kondisi Cuaca: {header['kondisi_cuaca']}\n"
            f"- Estimasi Selesai: {header['estimasi_selesai_hari']} hari\n\n"
            f"Mohon info nomor rekening untuk pembayaran DP. Terima kasih!"
        )

        pesan_encoded = urllib.parse.quote(pesan_teks)
        nomor_umkm = "6285932125532"  # Ganti dengan nomor WhatsApp asli UMKM Safiranaila
        link_wa = f"https://wa.me/{nomor_umkm}?text={pesan_encoded}"

        return {
            "status": "success",
            "id_pesanan": id_pesanan,
            "kode_order": header["kode_order"],
            "pesan_teks_preview": pesan_teks,
            "link_whatsapp": link_wa,
        }
    except HTTPException:
        raise
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal memproses link WhatsApp: {str(e)}")
    finally:
        cursor.close()
        conn.close()


# =============================================================================
# 11. ENDPOINT ANALITIK & INTEGRASI TIM DATA (ETL / BI / DASHBOARD)
# =============================================================================
@app.get("/api/analytics/ringkasan", tags=["Analitik & Dashboard"], dependencies=[Depends(verify_admin_key)])
def get_ringkasan_analitik():
    """
    Menyediakan KPI utama, tren penjualan bulanan, performa kategori motif,
    dan Top 5 motif rekomendasi SPK SAW untuk dashboard Frontend.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM pesanan WHERE status_pesanan != 'Dibatalkan') AS total_order,
                (SELECT COUNT(*) FROM detail_pesanan) AS total_baris_transaksi,
                (SELECT COALESCE(SUM(total_potong), 0) FROM pesanan WHERE status_pesanan != 'Dibatalkan') AS total_potong,
                (SELECT COALESCE(SUM(total_harga), 0) FROM pesanan WHERE status_pesanan != 'Dibatalkan') AS total_omzet_rp,
                (SELECT COUNT(*) FROM produk) AS total_motif,
                (SELECT COUNT(*) FROM pelanggan) AS total_pelanggan
            """
        )
        kpi = cursor.fetchone()

        cursor.execute(
            """
            SELECT
                bulan,
                COUNT(DISTINCT kode_order) AS jumlah_order,
                SUM(jumlah_potong) AS total_potong,
                SUM(total_nilai_rp) AS total_omzet_rp
            FROM v_fact_penjualan
            WHERE status_pesanan != 'Dibatalkan'
            GROUP BY bulan
            ORDER BY bulan ASC
            """
        )
        bulanan = cursor.fetchall()

        cursor.execute(
            """
            SELECT
                kategori_motif,
                COUNT(DISTINCT kode_motif) AS jumlah_motif,
                SUM(jumlah_potong) AS total_potong,
                SUM(total_nilai_rp) AS total_omzet_rp
            FROM v_fact_penjualan
            WHERE status_pesanan != 'Dibatalkan'
            GROUP BY kategori_motif
            ORDER BY total_omzet_rp DESC
            """
        )
        per_kategori = cursor.fetchall()

        cursor.execute(
            """
            SELECT
                id_produk, kode_motif, nama_motif, kategori_motif,
                estimasi_dasar_hari, skor_spk, peringkat_spk, rekomendasi_konsumen,
                total_potong_terjual, total_omzet_rp
            FROM v_ringkasan_motif
            ORDER BY peringkat_spk ASC, id_produk ASC
            LIMIT 5
            """
        )
        top_spk = cursor.fetchall()
        for row in top_spk:
            if row.get("skor_spk") is not None:
                row["skor_spk"] = float(row["skor_spk"])

        return {
            "status": "success",
            "kpi": kpi,
            "tren_bulanan": bulanan,
            "performa_kategori": per_kategori,
            "top_5_rekomendasi_spk": top_spk,
        }
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal memuat ringkasan analitik: {str(e)}")
    finally:
        cursor.close()
        conn.close()


@app.get("/api/analytics/penjualan", tags=["Analitik & Dashboard"], dependencies=[Depends(verify_admin_key)])
def get_fact_penjualan(
    bulan: Optional[str] = Query(None, description="Format YYYY-MM, contoh: 2026-08"),
    kategori: Optional[str] = Query(None, description="Filter berdasarkan kategori_motif"),
):
    """
    Endpoint Star Schema (membaca langsung dari view v_fact_penjualan)
    untuk sinkronisasi data transaksi terbaru ke pipeline ETL / BI tim Data.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        query = "SELECT * FROM v_fact_penjualan WHERE 1=1"
        params = []
        if bulan:
            query += " AND bulan = %s"
            params.append(bulan)
        if kategori:
            query += " AND kategori_motif = %s"
            params.append(kategori)
        query += " ORDER BY tanggal DESC, kode_transaksi DESC"

        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
        return {"status": "success", "jumlah_data": len(rows), "data": rows}
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Gagal memuat data penjualan: {str(e)}")
    finally:
        cursor.close()
        conn.close()