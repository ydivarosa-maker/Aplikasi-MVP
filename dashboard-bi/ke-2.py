from __future__ import annotations

import base64
import json
import re
import zlib
from html import escape
from pathlib import Path
from zipfile import BadZipFile

import pandas as pd
import plotly.graph_objects as go
import streamlit as st


embedded_in_dashboard = st.session_state.get("_ebatik_page_embedded", False)
if not embedded_in_dashboard:
    st.set_page_config(
        page_title="e-Batik | Best-Selling & Recommendations",
        page_icon="🧵",
        layout="wide",
        initial_sidebar_state="expanded",
    )

PRICE = 60_000
CRITERIA = ["C1", "C2", "C3", "C4", "C5"]
DEFAULT_WEIGHTS = {"C1": 0.25, "C2": 0.25, "C3": 0.20, "C4": 0.15, "C5": 0.15}
CRITERION_NAMES = {
    "EN": {
        "C1": "Fabric & Dye Quality",
        "C2": "Motif Complexity & Aesthetics",
        "C3": "Stamping / Craftsmanship",
        "C4": "Estimated Production Time",
        "C5": "Popularity / Buyer Interest",
    },
    "ID": {
        "C1": "Kualitas Kain & Pewarnaan",
        "C2": "Kerumitan & Estetika Motif",
        "C3": "Kerapian Cap / Pengerjaan",
        "C4": "Estimasi Lama Pengerjaan",
        "C5": "Popularitas / Minat Pembeli",
    },
}
FALLBACK_COLUMNS = [
    "Kode Motif",
    "Nama Motif",
    "Unit Terjual",
    *CRITERIA,
    "Skor Akhir (Vi)",
    "RANK",
    "Keterangan",
]

TEXT = {
    "EN": {
        "overview": "Overview Dashboard",
        "recommendations": "Best-Selling & Recommendations",
        "buyers": "Transaction & Buyer Insights",
        "production": "Cost & Production Performance",
        "reports": "Reports & Export",
        "preferences": "Display Preferences",
        "language": "Language",
        "theme": "Theme",
        "navigation": "Navigation",
        "title": "e-Batik — Best-Selling & Recommendations",
        "subtitle": "SAW ranking, recorded unit demand & production priorities",
        "all_techniques": "All Techniques",
        "technique": "Technique",
        "top_saw": "Top SAW Recommendation",
        "top_sold": "Highest Recorded Sales",
        "top10": "Top 10 Recommended",
        "estimated_sales": "Estimated Standard Value",
        "score": "SAW score",
        "units": "recorded units",
        "motifs": "motifs",
        "per_piece": "standard price / piece",
        "matrix": "Variant Demand & SAW Ranking",
        "matrix_note": "Rank and Vi score are taken from the SAW sheet; units are workbook totals, not a dated sales period.",
        "rank": "Rank",
        "motif": "Motif",
        "code": "Code",
        "units_sold": "Units Sold",
        "value": "Est. Value",
        "recommendation": "SAW Recommendation",
        "weights": "SAW Criterion Weights",
        "weights_note": "Full criterion names and weights are taken directly from the workbook.",
        "priority": "SAW Production Priority Queue",
        "priority_note": "Priority follows SAW rank. Stock quantities and reorder dates are not in the workbook.",
        "priority_action": "Review stock availability before production planning.",
        "sales_chart": "Recorded Sales & SAW Score Comparison",
        "sales_chart_note": "Six highest recorded unit totals. No daily or weekly trend is available in this workbook.",
        "source": "Data source",
        "source_fallback": "Built-in copy of the SAW dataset",
        "fallback_warning": "The Excel workbook was not found or readable; the built-in SAW copy is being used.",
        "workbook_error": "Workbook could not be read; built-in SAW copy is being used. Details: {error}",
        "refresh": "Refresh",
        "export": "Export CSV",
        "scope_all": "All SAW data",
        "scope_top10": "Top 10 SAW",
        "empty_filter": "No motifs in this technique category in the current workbook.",
        "data_limit": "No date, buyer, inventory quantity, daily velocity, stock cover, or restock schedule is present in the workbook. Those values are not estimated here.",
        "status_top10": "Highly Recommended (Top 10)",
        "status_recommended": "Recommended",
        "status_standard": "Standard Choice",
        "coming_soon": "This page is prepared for the next implementation stage.",
        "planned": {
            "overview": "Sales overview, SAW ranking and recommendation insights.",
            "buyers": "Transaction and buyer analysis when dated POS data is available.",
            "production": "Workshop costs, margins and production performance.",
            "reports": "SAW report downloads and export tools.",
        },
        "source_upload": "Excel workbook",
    },
    "ID": {
        "overview": "Overview Dashboard",
        "recommendations": "Best-Selling & Recommendations",
        "buyers": "Transaction & Buyer Insights",
        "production": "Cost & Production Performance",
        "reports": "Reports & Export",
        "preferences": "Preferensi Tampilan",
        "language": "Bahasa",
        "theme": "Tema",
        "navigation": "Menu Navigasi",
        "title": "e-Batik — Motif Terlaris & Rekomendasi",
        "subtitle": "Peringkat SAW, total unit terjual, dan prioritas produksi",
        "all_techniques": "Semua Teknik",
        "technique": "Teknik",
        "top_saw": "Rekomendasi SAW Teratas",
        "top_sold": "Penjualan Tercatat Tertinggi",
        "top10": "Rekomendasi Top 10",
        "estimated_sales": "Estimasi Nilai Standar",
        "score": "Skor SAW",
        "units": "unit tercatat",
        "motifs": "motif",
        "per_piece": "harga standar / pcs",
        "matrix": "Matriks Permintaan & Peringkat SAW",
        "matrix_note": "Rank dan skor Vi berasal dari sheet SAW; unit adalah total di workbook, bukan periode transaksi bertanggal.",
        "rank": "Rank",
        "motif": "Motif",
        "code": "Kode",
        "units_sold": "Unit Terjual",
        "value": "Estimasi Nilai",
        "recommendation": "Rekomendasi SAW",
        "weights": "Bobot Kriteria SAW",
        "weights_note": "Nama lengkap kriteria dan bobot dibaca dari workbook.",
        "priority": "Antrean Prioritas Produksi SAW",
        "priority_note": "Prioritas mengikuti rank SAW. Jumlah stok dan tanggal restock tidak ada di workbook.",
        "priority_action": "Periksa ketersediaan stok sebelum merencanakan produksi.",
        "sales_chart": "Perbandingan Penjualan Tercatat & Skor SAW",
        "sales_chart_note": "Enam total unit tercatat tertinggi. Workbook tidak menyediakan tren harian atau mingguan.",
        "source": "Sumber data",
        "source_fallback": "Salinan dataset SAW bawaan",
        "fallback_warning": "Workbook Excel tidak ditemukan atau tidak terbaca; dashboard memakai salinan SAW bawaan.",
        "workbook_error": "Workbook tidak dapat dibaca; salinan SAW bawaan digunakan. Detail: {error}",
        "refresh": "Muat ulang",
        "export": "Ekspor CSV",
        "scope_all": "Semua data SAW",
        "scope_top10": "Top 10 SAW",
        "empty_filter": "Tidak ada motif dalam kategori teknik ini pada workbook saat ini.",
        "data_limit": "Tanggal, pembeli, jumlah stok, kecepatan harian, cakupan stok, dan jadwal restock tidak tersedia di workbook. Nilai tersebut tidak direka.",
        "status_top10": "Sangat Direkomendasikan (Top 10)",
        "status_recommended": "Direkomendasikan",
        "status_standard": "Pilihan Standar",
        "coming_soon": "Halaman ini disiapkan untuk tahap berikutnya.",
        "planned": {
            "overview": "Ringkasan penjualan, peringkat SAW, dan wawasan rekomendasi.",
            "buyers": "Analisis transaksi dan pembeli jika data POS bertanggal tersedia.",
            "production": "Biaya workshop, margin, dan kinerja produksi.",
            "reports": "Unduhan laporan SAW dan alat ekspor.",
        },
        "source_upload": "Workbook Excel",
    },
}

THEMES = {
    "Warm Cream": {
        "background": "#F6F3EC",
        "card": "#FFFDF9",
        "border": "#E5DEC9",
        "text": "#17233B",
        "muted": "#667085",
        "accent": "#D97706",
        "green": "#047857",
        "navy": "#172554",
        "plot": "plotly_white",
    },
    "Slate Dark": {
        "background": "#0F172A",
        "card": "#1E293B",
        "border": "#334155",
        "text": "#F8FAFC",
        "muted": "#CBD5E1",
        "accent": "#F59E0B",
        "green": "#34D399",
        "navy": "#93C5FD",
        "plot": "plotly_dark",
    },
}

_FALLBACK_SAW_B64 = (
    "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"
)


def t(key: str) -> str:
    return TEXT[language][key]


def normalize_header(value: object) -> str:
    if pd.isna(value):
        return ""
    return re.sub(r"\s+", " ", str(value).strip().lower())


def find_header(raw: pd.DataFrame, tokens: tuple[str, ...]) -> tuple[int, dict[str, int]]:
    for row_index, row in raw.iterrows():
        headers = {normalize_header(value): column for column, value in row.items()}
        joined = " | ".join(headers)
        if all(token in joined for token in tokens):
            return int(row_index), headers
    raise ValueError(f"Could not find header containing {tokens}.")


def find_column(headers: dict[str, int], token: str) -> int | None:
    return next(
        (
            column
            for header, column in headers.items()
            if header == token
            or header.startswith(token + " ")
            or header.startswith(token + " (")
        ),
        None,
    )


def canonical_status(value: object, rank: int) -> str:
    text = str(value).strip().lower()
    if rank <= 10 or "top 10" in text:
        return "sangat Direkomendasikan (top 10)"
    if "pilihan standar" in text:
        return "Pilihan Standar"
    if "direkomendasikan" in text:
        return "Direkomendasikan"
    return str(value).strip() or "Direkomendasikan"


def read_saw_workbook(source: object) -> tuple[pd.DataFrame, dict[str, float]]:
    excel = pd.ExcelFile(source)
    if "SAW" not in excel.sheet_names:
        raise ValueError("Workbook must include the SAW sheet.")
    raw = pd.read_excel(excel, sheet_name="SAW", header=None)

    criteria_row, criteria_headers = find_header(raw, ("kode", "nama kriteria", "bobot"))
    criteria_code = find_column(criteria_headers, "kode")
    weight_column = find_column(criteria_headers, "bobot")
    if criteria_code is None or weight_column is None:
        raise ValueError("Criteria header must include code and weight.")
    weights: dict[str, float] = {}
    for _, row in raw.iloc[criteria_row + 1 :].iterrows():
        code = row.iloc[criteria_code]
        if pd.isna(code):
            if weights:
                break
            continue
        code = str(code).strip().upper()
        if code in CRITERIA:
            weight = pd.to_numeric(row.iloc[weight_column], errors="coerce")
            if pd.notna(weight):
                weights[code] = float(weight)
    if set(weights) != set(CRITERIA):
        raise ValueError("Workbook is missing one or more C1-C5 weights.")

    alternatives_row, alternatives_headers = find_header(
        raw, ("kode motif", "nama motif", "c1")
    )
    rank_row, rank_headers = find_header(raw, ("kode motif", "skor akhir", "rank"))
    code_col = find_column(alternatives_headers, "kode motif")
    name_col = find_column(alternatives_headers, "nama motif")
    units_col = next(
        (
            column
            for header, column in alternatives_headers.items()
            if "terjual" in header or "unit" in header
        ),
        None,
    )
    criteria_cols = {
        criterion: find_column(alternatives_headers, criterion.lower())
        for criterion in CRITERIA
    }
    if code_col is None or name_col is None or any(
        value is None for value in criteria_cols.values()
    ):
        raise ValueError("Alternative table must contain motif codes, names and C1-C5.")

    alternatives: list[dict[str, object]] = []
    for _, row in raw.iloc[alternatives_row + 1 :].iterrows():
        code = row.iloc[code_col]
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if alternatives:
                break
            continue
        item: dict[str, object] = {
            "Kode Motif": str(code).strip(),
            "Nama Motif": str(row.iloc[name_col]).strip(),
            "Unit Terjual": (
                pd.to_numeric(row.iloc[units_col], errors="coerce")
                if units_col is not None
                else float("nan")
            ),
        }
        for criterion, column in criteria_cols.items():
            assert column is not None
            item[criterion] = pd.to_numeric(row.iloc[column], errors="coerce")
        alternatives.append(item)

    rank_code = find_column(rank_headers, "kode motif")
    score_col = find_column(rank_headers, "skor akhir")
    rank_col = find_column(rank_headers, "rank")
    status_col = next(
        (column for header, column in rank_headers.items() if "keterangan" in header),
        None,
    )
    if rank_code is None or score_col is None or rank_col is None:
        raise ValueError("Ranking table must include code, final score and rank.")
    results: dict[str, dict[str, object]] = {}
    for _, row in raw.iloc[rank_row + 1 :].iterrows():
        code = row.iloc[rank_code]
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if results:
                break
            continue
        code = str(code).strip()
        results[code] = {
            "Skor Akhir (Vi)": pd.to_numeric(row.iloc[score_col], errors="coerce"),
            "RANK": pd.to_numeric(row.iloc[rank_col], errors="coerce"),
            "Keterangan Sumber": (
                str(row.iloc[status_col]).strip()
                if status_col is not None and pd.notna(row.iloc[status_col])
                else ""
            ),
        }
    data = pd.DataFrame(alternatives).merge(
        pd.DataFrame([{"Kode Motif": code, **result} for code, result in results.items()]),
        on="Kode Motif",
        how="left",
        validate="one_to_one",
    )
    if data["Skor Akhir (Vi)"].isna().any() or data["RANK"].isna().any():
        raise ValueError("An alternative is missing a SAW score or rank.")
    data["RANK"] = data["RANK"].astype(int)
    data["Keterangan"] = [
        canonical_status(status, int(rank))
        for status, rank in zip(data["Keterangan Sumber"], data["RANK"])
    ]
    data["Harga Standar (Rp)"] = PRICE
    data["Nilai Standar (Rp)"] = data["Unit Terjual"] * PRICE
    data = data.sort_values(["RANK", "Kode Motif"]).reset_index(drop=True)
    return data, weights


def fallback_data() -> tuple[pd.DataFrame, dict[str, float]]:
    rows = json.loads(zlib.decompress(base64.b64decode(_FALLBACK_SAW_B64)))
    data = pd.DataFrame(rows, columns=FALLBACK_COLUMNS)
    data["RANK"] = data["RANK"].astype(int)
    data["Keterangan"] = [
        canonical_status(status, int(rank))
        for status, rank in zip(data["Keterangan"], data["RANK"])
    ]
    data["Harga Standar (Rp)"] = PRICE
    data["Nilai Standar (Rp)"] = data["Unit Terjual"] * PRICE
    return data.sort_values(["RANK", "Kode Motif"]).reset_index(drop=True), DEFAULT_WEIGHTS.copy()


def workbook_candidates() -> list[Path]:
    folder = Path(__file__).resolve().parent
    return [
        folder / "SPK SAW FINISH_2.xlsx",
        folder / "SPK SAW FINISH.xlsx",
        folder.parent / "SPK SAW FINISH_2.xlsx",
        folder.parent / "SPK SAW FINISH.xlsx",
    ]


def load_data() -> tuple[pd.DataFrame, dict[str, float], str, str | None]:
    errors: list[str] = []
    for path in workbook_candidates():
        if not path.is_file():
            continue
        try:
            data, weights = read_saw_workbook(path)
            return data, weights, path.name, None
        except (ValueError, KeyError, IndexError, OSError, ImportError, BadZipFile) as error:
            errors.append(f"{path.name}: {error}")
    data, weights = fallback_data()
    detail = "; ".join(errors) if errors else None
    return data, weights, t("source_fallback"), detail


def format_idr(value: float) -> str:
    return f"Rp {value:,.0f}".replace(",", ".")


def compact_idr(value: float) -> str:
    if value >= 1_000_000:
        amount = value / 1_000_000
        return (
            f"Rp {amount:.1f}".replace(".", ",") + " jt"
            if language == "ID"
            else f"Rp {amount:.1f}M"
        )
    return format_idr(value)


def format_number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def classify_technique(name: object) -> str:
    text = str(name).lower()
    if "tulis" in text:
        return "Batik Tulis"
    if "kombinasi" in text:
        return "Batik Kombinasi"
    if "cap" in text:
        return "Batik Cap"
    if "kontemporer" in text:
        return "Batik Kontemporer"
    return "Batik Pesisir"


def localized_status(status: object) -> str:
    value = str(status).lower()
    if "top 10" in value:
        return t("status_top10")
    if "pilihan standar" in value:
        return t("status_standard")
    return t("status_recommended")


def card(label: str, value: str, detail: str, badge: str = "", leader: bool = False) -> None:
    badge_html = f'<span class="badge">{escape(badge)}</span>' if badge else ""
    leader_class = " leader" if leader else ""
    st.markdown(
        f"""
        <div class="metric-card{leader_class}">
            <div class="metric-top"><span>{escape(label)}</span>{badge_html}</div>
            <div class="metric-value">{escape(value)}</div>
            <div class="metric-detail">{escape(detail)}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


language = st.session_state.get(
    "language" if embedded_in_dashboard else "language_ke2",
    "EN",
)

if embedded_in_dashboard:
    theme = st.session_state.get("theme", "Warm Cream")
    selected_page = "recommendations"
else:
    with st.sidebar:
        st.markdown(
            """
            <div class="brand">
              <div class="brand-icon">✿</div>
              <div><b>e-Batik</b><small>UMKM Batik BI</small></div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        st.divider()
        with st.container(border=True):
            st.caption(t("preferences"))
            language = st.radio(
                t("language"),
                ["ID", "EN"],
                index=1,
                horizontal=True,
                key="language_ke2",
            )
            theme = st.radio(
                t("theme"),
                ["Warm Cream", "Slate Dark"],
                horizontal=True,
                key="theme_ke2",
            )
        pages = ["overview", "recommendations", "buyers", "production", "reports"]
        selected_page = st.radio(
            t("navigation"),
            pages,
            format_func=lambda key: {
                "overview": "▦  " + t("overview"),
                "recommendations": "✦  " + t("recommendations"),
                "buyers": "◉  " + t("buyers"),
                "production": "⚒  " + t("production"),
                "reports": "▤  " + t("reports"),
            }[key],
            index=1,
            key="page_ke2",
        )
        st.markdown(
            """
            <div class="profile">
              <div class="avatar">AA</div>
              <div><b>Arini Alufazzayan</b><small>BI &amp; Data Lead</small></div>
            </div>
            """,
            unsafe_allow_html=True,
        )

colors = THEMES[theme]
st.markdown(
    f"""
    <style>
    :root {{
      --bg:{colors['background']}; --card:{colors['card']}; --border:{colors['border']};
      --text:{colors['text']}; --muted:{colors['muted']}; --accent:{colors['accent']};
      --green:{colors['green']};
    }}
    .stApp {{ min-height:100vh; background:var(--bg); color:var(--text); }}
    [data-testid="stAppViewContainer"] {{ overflow-x:auto !important; overflow-y:auto !important; }}
    [data-testid="stSidebar"], [data-testid="stSidebar"] > div:first-child {{
      width:220px !important; min-width:220px !important; max-width:220px !important;
      background:#10182b; border-right:1px solid #253149;
    }}
    [data-testid="stSidebar"] [data-testid="stSidebarUserContent"] {{ padding:.8rem .65rem 5rem !important; }}
    [data-testid="stSidebar"] p, [data-testid="stSidebar"] [data-testid="stWidgetLabel"] p {{ color:#f8fafc; }}
    [data-testid="stSidebar"] [data-testid="stCaptionContainer"] {{ color:#aab6c8; font-size:9px; }}
    [data-testid="stSidebar"] [data-testid="stVerticalBlockBorderWrapper"] {{
      background:#18243a; border-color:#2b3850; border-radius:12px;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] {{
      display:flex; flex-wrap:wrap; gap:4px;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label {{
      box-sizing:border-box; max-width:100%; min-width:0; width:auto;
      padding:5px 7px; border-radius:8px; color:#d7dfeb;
      white-space:normal !important; overflow-wrap:anywhere; font-size:9px;
      line-height:1.25; transition:background .15s ease;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label:has(input:checked) {{
      background:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label p {{
      color:inherit !important; font-size:9px !important; line-height:1.25 !important;
      white-space:normal !important; overflow-wrap:anywhere;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [data-baseweb="radio"],
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label > div:first-child {{
      display:none !important;
    }}
    [data-testid="stSidebar"] .st-key-page_ke2 [role="radiogroup"] {{
      display:flex; flex-direction:column; align-items:stretch;
    }}
    [data-testid="stSidebar"] .st-key-page_ke2 [role="radiogroup"] label {{ width:100%; }}
    .block-container, [data-testid="stMainBlockContainer"] {{
      max-width:none !important; padding:.9rem 1rem 1.2rem !important; min-width:0;
    }}
    [data-testid="stHeader"], [data-testid="stToolbar"], [data-testid="stDecoration"] {{
      display:none !important; height:0 !important;
    }}
    [data-testid="stMain"] h1 {{ color:var(--text); font-size:1.15rem !important; margin:0 0 .1rem !important; }}
    [data-testid="stMain"] h2, [data-testid="stMain"] h3 {{
      color:var(--text); font-size:.91rem !important; letter-spacing:-.01em;
    }}
    [data-testid="stCaptionContainer"] {{ font-size:.68rem; line-height:1.3; }}
    [data-testid="stVerticalBlockBorderWrapper"] {{
      background:var(--card); border-color:var(--border); border-radius:12px;
    }}
    [data-testid="stMain"] [data-testid="stVerticalBlockBorderWrapper"] > div {{ padding:.6rem; }}
    [data-testid="stDataFrame"], [data-testid="stPlotlyChart"] {{
      border:1px solid var(--border); border-radius:10px; background:var(--card); padding:3px;
    }}
    [data-testid="stDownloadButton"] button, [data-testid="stButton"] button {{
      min-height:2.1rem; border-radius:8px; font-size:.8rem;
    }}
    [data-testid="stDownloadButton"] button[kind="primary"] {{ background:#111a36; color:#fff; border:0; }}
    [data-testid="stMain"] [class*="st-key-ke2_period_"] button,
    [data-testid="stMain"] [class*="st-key-ke2_technique_"] button {{
      min-height:1.9rem; padding:.2rem .3rem; font-size:8px; line-height:1.2;
      white-space:normal; overflow-wrap:anywhere;
    }}
    .brand {{ display:flex; align-items:center; gap:9px; color:#f8fafc; }}
    .brand-icon {{ display:flex; align-items:center; justify-content:center; width:30px; height:30px;
      border-radius:9px; background:#f6d889; color:#17233b; }}
    .brand b {{ display:block; font-size:13px; }}
    .brand small {{ display:block; color:#aab6c8; font-size:8px; }}
    .profile {{ position:fixed; left:10px; bottom:10px; z-index:999; display:flex; align-items:center;
      gap:8px; width:185px; padding:8px; border-radius:11px; color:#f8fafc;
      background:#1b263b; border:1px solid #2b3850; font-size:9px; }}
    .profile small {{ display:block; color:#b7c3d4; font-size:8px; margin-top:2px; }}
    .avatar {{ width:28px; height:28px; flex:none; border-radius:50%; display:grid; place-items:center;
      background:#f6d889; color:#17233b; font-weight:700; }}
    .metric-card {{ min-height:80px; padding:10px 11px; border:1px solid var(--border);
      border-radius:11px; background:var(--card); box-shadow:0 2px 7px rgba(23,35,59,.04); }}
    .metric-card.leader {{ border-color:#e8c982; }}
    .metric-top {{ display:flex; align-items:center; justify-content:space-between; gap:5px;
      color:var(--muted); font-size:9px; line-height:1.2; }}
    .metric-value {{ color:var(--text); font-size:17px; font-weight:750; line-height:1.2;
      margin-top:8px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }}
    .metric-detail {{ color:var(--muted); font-size:8px; margin-top:4px; }}
    .badge {{ background:#e4f6ed; color:#087b57; padding:2px 6px; border-radius:10px;
      font-size:8px; font-weight:700; white-space:nowrap; }}
    .priority-card {{ margin:6px 0; padding:9px 10px; border-radius:9px;
      border:1px solid var(--border); background:var(--bg); }}
    .priority-card strong {{ font-size:9px; color:var(--text); }}
    .priority-card small {{ display:block; color:var(--muted); font-size:8px; line-height:1.35; margin-top:4px; }}
    @media(max-width:900px) {{
      [data-testid="stSidebar"], [data-testid="stSidebar"] > div:first-child {{
        width:205px !important; min-width:205px !important; max-width:205px !important;
      }}
      .profile {{ width:175px; }}
      .block-container, [data-testid="stMainBlockContainer"] {{ padding:.65rem .55rem !important; }}
    }}
    </style>
    """,
    unsafe_allow_html=True,
)

df, weights, source_name, load_error = load_data()
if load_error:
    st.warning(t("workbook_error").format(error=load_error))
elif source_name == t("source_fallback"):
    st.info(t("fallback_warning"))

df["Kategori"] = df["Nama Motif"].map(classify_technique)
df["Harga Standar (Rp)"] = PRICE
df["Nilai Standar (Rp)"] = df["Unit Terjual"] * PRICE
top10_count = int((df["RANK"] <= 10).sum())
total_units = float(df["Unit Terjual"].fillna(0).sum())
total_value = total_units * PRICE
top_saw = df.loc[df["RANK"].idxmin()]
top_sold = df.loc[df["Unit Terjual"].idxmax()]

if selected_page != "recommendations":
    st.title(f"e-Batik — {t(selected_page)}")
    st.caption(t("subtitle"))
    with st.container(border=True):
        st.markdown(f"### {t('coming_soon')}")
        planned_key = selected_page if selected_page != "overview" else "overview"
        st.write(TEXT[language]["planned"][planned_key])
else:
    title_col, control_col = st.columns([1.55, 1.1], vertical_alignment="center")
    with title_col:
        st.title(t("title"))
        st.caption(t("subtitle"))
    with control_col:
        period_col, refresh_col, export_col = st.columns(
            [1.45, 0.35, 0.85], vertical_alignment="center"
        )
        with period_col:
            if "ke2_period" not in st.session_state:
                st.session_state["ke2_period"] = "all"
            period_buttons = st.columns(2, gap="small")
            for column, value, label in zip(
                period_buttons,
                ["all", "top10"],
                [t("scope_all"), t("scope_top10")],
            ):
                with column:
                    st.button(
                        label,
                        key=f"ke2_period_{value}",
                        type=(
                            "primary"
                            if st.session_state["ke2_period"] == value
                            else "secondary"
                        ),
                        use_container_width=True,
                        on_click=lambda selected=value: st.session_state.__setitem__(
                            "ke2_period", selected
                        ),
                    )
            period = st.session_state["ke2_period"]
        with refresh_col:
            if st.button("↻", help=t("refresh"), use_container_width=True):
                st.rerun()
        with export_col:
            export_data = df.drop(columns=["Kategori"])
            st.download_button(
                t("export"),
                data=export_data.to_csv(index=False).encode("utf-8-sig"),
                file_name="e-batik-saw-recommendations.csv",
                mime="text/csv",
                type="primary",
                use_container_width=True,
            )

    selected = df.nsmallest(10, "RANK") if period == "top10" else df
    available_categories = [
        "Batik Tulis",
        "Batik Cap",
        "Batik Kombinasi",
        "Batik Kontemporer",
        "Batik Pesisir",
    ]
    category_options = ["all", *available_categories]
    if "ke2_technique" not in st.session_state:
        st.session_state["ke2_technique"] = "all"
    st.caption(t("technique"))
    category_columns = st.columns(len(category_options), gap="small")
    for column, value in zip(category_columns, category_options):
        label = t("all_techniques") if value == "all" else value
        with column:
            st.button(
                label,
                key=f"ke2_technique_{value}",
                type=(
                    "primary"
                    if st.session_state["ke2_technique"] == value
                    else "secondary"
                ),
                use_container_width=True,
                on_click=lambda selected=value: st.session_state.__setitem__(
                    "ke2_technique", selected
                ),
            )
    chosen_category = st.session_state["ke2_technique"]
    filtered = (
        selected.copy()
        if chosen_category == "all"
        else selected.loc[selected["Kategori"] == chosen_category].copy()
    )

    top10 = df.nsmallest(10, "RANK")
    metrics = st.columns(4, gap="small")
    with metrics[0]:
        card(
            t("top_saw"),
            str(top_saw["Nama Motif"]),
            f"{top_saw['Kode Motif']} · Vi {top_saw['Skor Akhir (Vi)']:.3f}",
            f"#{int(top_saw['RANK'])}",
            leader=True,
        )
    with metrics[1]:
        card(
            t("top_sold"),
            f"{format_number(float(top_sold['Unit Terjual']))} pcs",
            f"{top_sold['Kode Motif']} · {top_sold['Nama Motif']}",
            "Workbook total",
        )
    with metrics[2]:
        card(
            t("top10"),
            f"{top10_count} / {len(df)}",
            t("recommendation"),
            "SAW rank ≤ 10",
        )
    with metrics[3]:
        card(
            t("estimated_sales"),
            compact_idr(total_value),
            f"{format_number(total_units)} pcs × {format_idr(PRICE)}",
            t("per_piece"),
        )

    left, right = st.columns([1.62, 1], gap="small")
    with left:
        with st.container(border=True):
            header, count = st.columns([4, 1], vertical_alignment="center")
            with header:
                st.subheader(t("matrix"))
                st.caption(t("matrix_note"))
            with count:
                st.caption(f"{len(filtered)} {t('motifs')}")

            if filtered.empty:
                st.info(t("empty_filter"))
            else:
                ranking_table = pd.DataFrame(
                    {
                        t("rank"): [f"#{int(value)}" for value in filtered["RANK"]],
                        t("motif"): filtered["Nama Motif"],
                        t("code"): filtered["Kode Motif"],
                        t("technique"): filtered["Kategori"],
                        t("units_sold"): filtered["Unit Terjual"].map(
                            lambda value: format_number(float(value)) if pd.notna(value) else "—"
                        ),
                        t("value"): filtered["Nilai Standar (Rp)"].map(
                            lambda value: compact_idr(float(value)) if pd.notna(value) else "—"
                        ),
                        t("score"): filtered["Skor Akhir (Vi)"].map(
                            lambda value: f"{float(value):.3f}"
                        ),
                        t("recommendation"): filtered["Keterangan"].map(localized_status),
                    }
                )
                st.dataframe(
                    ranking_table,
                    use_container_width=True,
                    hide_index=True,
                    height=350,
                    column_config={
                        t("rank"): st.column_config.TextColumn(t("rank"), width=65),
                        t("motif"): st.column_config.TextColumn(t("motif"), width=260),
                        t("code"): st.column_config.TextColumn(t("code"), width=100),
                        t("technique"): st.column_config.TextColumn(t("technique"), width=150),
                        t("units_sold"): st.column_config.TextColumn(t("units_sold"), width=90),
                        t("value"): st.column_config.TextColumn(t("value"), width=110),
                        t("score"): st.column_config.TextColumn(t("score"), width=80),
                        t("recommendation"): st.column_config.TextColumn(
                            t("recommendation"), width=190
                        ),
                    },
                )

        with st.container(border=True):
            st.subheader(t("sales_chart"))
            st.caption(t("sales_chart_note"))
            chart_data = df.nlargest(6, "Unit Terjual").sort_values("Unit Terjual")
            fig = go.Figure()
            fig.add_bar(
                x=chart_data["Unit Terjual"],
                y=chart_data["Nama Motif"].map(
                    lambda value: value if len(value) < 30 else value[:27] + "…"
                ),
                orientation="h",
                name=t("units_sold"),
                marker_color=colors["navy"],
                customdata=chart_data[["Kode Motif", "Skor Akhir (Vi)", "RANK"]].to_numpy(),
                hovertemplate=(
                    "%{y}<br>"
                    + t("units_sold")
                    + ": %{x}<br>"
                    + t("score")
                    + ": %{customdata[1]:.3f}<br>"
                    + t("rank")
                    + ": #%{customdata[2]}<extra></extra>"
                ),
            )
            fig.update_layout(
                template=colors["plot"],
                paper_bgcolor=colors["card"],
                plot_bgcolor=colors["card"],
                font={"color": colors["text"], "family": "Inter, sans-serif", "size": 9},
                margin={"l": 4, "r": 8, "t": 5, "b": 5},
                height=230,
                showlegend=False,
                xaxis={"title": t("units_sold"), "showgrid": False},
                yaxis={"title": None},
            )
            st.plotly_chart(fig, use_container_width=True, config={"displayModeBar": False})

    with right:
        with st.container(border=True):
            st.subheader(t("weights"))
            st.caption(t("weights_note"))
            criterion_codes = list(weights)
            criterion_names = [
                CRITERION_NAMES[language][criterion]
                for criterion in criterion_codes
            ]
            weight_labels = [
                f"{criterion}<br>{name}"
                for criterion, name in zip(criterion_codes, criterion_names)
            ]
            weight_fig = go.Figure(
                go.Bar(
                    x=list(weights.values()),
                    y=criterion_codes,
                    orientation="h",
                    marker_color=[
                        colors["accent"],
                        colors["green"],
                        colors["navy"],
                        "#667085",
                        "#8B7DB8",
                    ],
                    text=[f"{weight:.0%}" for weight in weights.values()],
                    textposition="outside",
                    cliponaxis=False,
                    customdata=criterion_names,
                    hovertemplate="%{customdata}<br>%{x:.0%}<extra></extra>",
                )
            )
            weight_fig.update_layout(
                template=colors["plot"],
                paper_bgcolor=colors["card"],
                plot_bgcolor=colors["card"],
                font={"color": colors["text"], "family": "Inter, sans-serif", "size": 9},
                margin={"l": 8, "r": 26, "t": 4, "b": 4},
                height=280,
                showlegend=False,
                xaxis={"range": [0, 0.36], "visible": False},
                yaxis={
                    "title": None,
                    "autorange": "reversed",
                    "tickmode": "array",
                    "tickvals": criterion_codes,
                    "ticktext": weight_labels,
                    "automargin": True,
                    "tickfont": {"size": 8},
                },
            )
            st.plotly_chart(weight_fig, use_container_width=True, config={"displayModeBar": False})

        with st.container(border=True):
            st.subheader(t("priority"))
            st.caption(t("priority_note"))
            for _, row in top10.head(5).iterrows():
                motif = escape(str(row["Nama Motif"]))
                code = escape(str(row["Kode Motif"]))
                status = escape(localized_status(row["Keterangan"]))
                units = format_number(float(row["Unit Terjual"]))
                score = f"{float(row['Skor Akhir (Vi)']):.3f}"
                st.markdown(
                    f"""
                    <div class="priority-card">
                      <strong>#{int(row['RANK'])} · {motif}</strong>
                      <small>{code} · {units} {escape(t('units'))} · Vi {score}<br>
                      {status}. {escape(t('priority_action'))}</small>
                    </div>
                    """,
                    unsafe_allow_html=True,
                )
            st.caption(t("data_limit"))
    st.caption(f"{t('source')}: {source_name} · {t('data_limit')}")