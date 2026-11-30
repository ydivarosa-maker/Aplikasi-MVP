# Dasbor BI Streamlit

Tempatkan file aplikasi Streamlit berikut di folder ini:

- `awal.py`
- `ke2.py`
- `ke3.py`
- `ke4.py`
- `ke5.py`
- `app.py` (jika dipakai oleh aplikasi)
- `requirements.txt`

Jalankan dari root proyek:

```powershell
python -m pip install -r dashboard-bi/requirements.txt
streamlit run dashboard-bi/awal.py --server.port 8501
```

Lalu buka halaman `/dasbor` pada aplikasi Next.js. Halaman tersebut menyematkan
Streamlit dari `http://localhost:8501/?embed=true`.
