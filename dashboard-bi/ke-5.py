from __future__ import annotations

import io
import re
from html import escape
from pathlib import Path

import pandas as pd
import streamlit as st


embedded = st.session_state.get("_ebatik_page_embedded", False)
if not embedded:
    st.set_page_config(
        page_title="e-Batik | Reports & Export",
        page_icon="🧵",
        layout="wide",
        initial_sidebar_state="expanded",
    )

PRICE = 60_000
CRITERIA = ["C1", "C2", "C3", "C4", "C5"]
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
CRITERION_TYPES = {
    "C1": "Benefit",
    "C2": "Benefit",
    "C3": "Benefit",
    "C4": "Cost",
    "C5": "Benefit",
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
    },
    "Slate Dark": {
        "background": "#0F172A",
        "card": "#1E293B",
        "border": "#334155",
        "text": "#F8FAFC",
        "muted": "#CBD5E1",
        "accent": "#F59E0B",
        "green": "#34D399",
    },
}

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
        "title": "e-Batik — Reports & Export",
        "subtitle": "SAW snapshots, shareable reports and export tools",
        "source": "Data source",
        "report_count": "SAW Motifs",
        "recommended": "Top 10 Recommended",
        "formats": "Export Formats",
        "standard_price": "Standard Price",
        "motifs": "motifs",
        "available": "available",
        "snapshot": "Workbook snapshot",
        "report_catalogue": "Available SAW Reports",
        "catalogue_note": "Reports are generated from the current SAW workbook data; no historical export log is available.",
        "report_name": "Report",
        "scope": "Scope",
        "rows": "Rows",
        "format": "Format",
        "status": "Status",
        "ready": "Ready",
        "all_name": "Full SAW Ranking",
        "all_scope": "All alternatives",
        "top_name": "Top 10 Recommendations",
        "top_scope": "SAW rank ≤ 10",
        "weights_name": "SAW Criterion Weights",
        "weights_scope": "C1–C5 criteria",
        "builder": "Quick Report Builder",
        "builder_note": "Choose a report scope and format, then download the generated file.",
        "dataset_scope": "Dataset Scope",
        "all_data": "All SAW Motifs",
        "top10_data": "Top 10 SAW",
        "weights_data": "Criteria Weights",
        "report_format": "Export Format",
        "csv": "CSV",
        "xlsx": "XLSX",
        "period": "Reporting Window",
        "period_value": "SAW workbook snapshot — no transaction dates",
        "download": "Download Report",
        "governance": "Export & Governance Notes",
        "governance_1": "Standard motif price is fixed at Rp60,000 per piece for estimated values.",
        "governance_2": "SAW rank, score, criteria and recorded units are sourced from the workbook.",
        "governance_3": "The workbook contains no transaction dates, buyer records, export history or scheduled digests.",
        "fallback": "The workbook could not be found or read. Open this page from awal.py to use its built-in SAW fallback.",
        "page_ready": "This page is prepared for the next implementation stage.",
        "criterion": "Criterion",
        "criterion_name": "Criterion Name",
        "criterion_type": "Type",
        "weight": "Weight",
        "rank": "Rank",
        "code": "Motif Code",
        "motif": "Motif Name",
        "units": "Units Sold",
        "score": "SAW Score (Vi)",
        "recommendation": "Recommendation",
        "price_column": "Standard Price (Rp)",
        "value_column": "Estimated Standard Value (Rp)",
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
        "title": "e-Batik — Laporan & Ekspor",
        "subtitle": "Snapshot SAW, laporan siap unduh, dan alat ekspor",
        "source": "Sumber data",
        "report_count": "Motif SAW",
        "recommended": "Rekomendasi Top 10",
        "formats": "Format Ekspor",
        "standard_price": "Harga Standar",
        "motifs": "motif",
        "available": "tersedia",
        "snapshot": "Snapshot workbook",
        "report_catalogue": "Laporan SAW Tersedia",
        "catalogue_note": "Laporan dibuat dari data workbook SAW saat ini; riwayat ekspor tidak tersedia.",
        "report_name": "Laporan",
        "scope": "Cakupan",
        "rows": "Baris",
        "format": "Format",
        "status": "Status",
        "ready": "Siap",
        "all_name": "Peringkat SAW Lengkap",
        "all_scope": "Semua alternatif",
        "top_name": "Rekomendasi Top 10",
        "top_scope": "Rank SAW ≤ 10",
        "weights_name": "Bobot Kriteria SAW",
        "weights_scope": "Kriteria C1–C5",
        "builder": "Pembuat Laporan Cepat",
        "builder_note": "Pilih cakupan data dan format, lalu unduh file yang dihasilkan.",
        "dataset_scope": "Cakupan Data",
        "all_data": "Semua Motif SAW",
        "top10_data": "Top 10 SAW",
        "weights_data": "Bobot Kriteria",
        "report_format": "Format Ekspor",
        "csv": "CSV",
        "xlsx": "XLSX",
        "period": "Periode Laporan",
        "period_value": "Snapshot workbook SAW — tanpa tanggal transaksi",
        "download": "Unduh Laporan",
        "governance": "Catatan Ekspor & Tata Kelola",
        "governance_1": "Harga standar motif ditetapkan Rp60.000/pcs untuk estimasi nilai.",
        "governance_2": "Rank, skor SAW, kriteria, dan unit tercatat bersumber dari workbook.",
        "governance_3": "Workbook tidak memuat tanggal transaksi, data pembeli, riwayat ekspor, atau jadwal laporan.",
        "fallback": "Workbook tidak ditemukan atau tidak terbaca. Buka halaman ini dari awal.py untuk memakai fallback SAW bawaan.",
        "page_ready": "Halaman ini disiapkan untuk tahap berikutnya.",
        "criterion": "Kode Kriteria",
        "criterion_name": "Nama Kriteria",
        "criterion_type": "Jenis",
        "weight": "Bobot",
        "rank": "Rank",
        "code": "Kode Motif",
        "motif": "Nama Motif",
        "units": "Unit Terjual",
        "score": "Skor SAW (Vi)",
        "recommendation": "Rekomendasi",
        "price_column": "Harga Standar (Rp)",
        "value_column": "Estimasi Nilai Standar (Rp)",
    },
}

language = (
    st.session_state.get("language", "EN")
    if embedded
    else st.session_state.get("language_ke5", "EN")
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
        if all(token in " | ".join(headers) for token in tokens):
            return int(row_index), headers
    raise ValueError(f"Could not find SAW header containing {tokens}.")


def matching_column(headers: dict[str, int], token: str) -> int | None:
    return next(
        (
            index
            for name, index in headers.items()
            if name == token
            or name.startswith(token + " ")
            or name.startswith(token + " (")
        ),
        None,
    )


def read_saw_workbook(path: Path) -> tuple[pd.DataFrame, dict[str, float]]:
    raw = pd.read_excel(path, sheet_name="SAW", header=None)
    alternatives_row, alternatives_headers = find_header(
        raw, ("kode motif", "nama motif", "c1")
    )
    rank_row, rank_headers = find_header(raw, ("kode motif", "skor akhir", "rank"))
    code_column = matching_column(alternatives_headers, "kode motif")
    name_column = matching_column(alternatives_headers, "nama motif")
    units_column = next(
        (
            column
            for header, column in alternatives_headers.items()
            if "terjual" in header or "unit" in header
        ),
        None,
    )
    criteria_columns = {
        criterion: matching_column(alternatives_headers, criterion.lower())
        for criterion in CRITERIA
    }
    if code_column is None or name_column is None or any(
        column is None for column in criteria_columns.values()
    ):
        raise ValueError("The SAW sheet is missing motif or C1-C5 columns.")

    alternatives: list[dict[str, object]] = []
    for _, row in raw.iloc[alternatives_row + 1 :].iterrows():
        code = row.iloc[code_column]
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if alternatives:
                break
            continue
        alternatives.append(
            {
                "Kode Motif": str(code).strip(),
                "Nama Motif": str(row.iloc[name_column]).strip(),
                "Unit Terjual": (
                    pd.to_numeric(row.iloc[units_column], errors="coerce")
                    if units_column is not None
                    else 0
                ),
            }
        )
    rank_code = matching_column(rank_headers, "kode motif")
    score_column = matching_column(rank_headers, "skor akhir")
    rank_column = matching_column(rank_headers, "rank")
    status_column = next(
        (column for key, column in rank_headers.items() if "keterangan" in key),
        None,
    )
    if rank_code is None or score_column is None or rank_column is None:
        raise ValueError("The SAW ranking table is incomplete.")

    ranking: list[dict[str, object]] = []
    for _, row in raw.iloc[rank_row + 1 :].iterrows():
        code = row.iloc[rank_code]
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if ranking:
                break
            continue
        ranking.append(
            {
                "Kode Motif": str(code).strip(),
                "Skor Akhir (Vi)": pd.to_numeric(row.iloc[score_column], errors="coerce"),
                "RANK": pd.to_numeric(row.iloc[rank_column], errors="coerce"),
                "Keterangan": (
                    str(row.iloc[status_column]).strip()
                    if status_column is not None and pd.notna(row.iloc[status_column])
                    else ""
                ),
            }
        )
    data = pd.DataFrame(alternatives).merge(
        pd.DataFrame(ranking),
        on="Kode Motif",
        how="left",
        validate="one_to_one",
    )
    if data.empty or data["RANK"].isna().any():
        raise ValueError("SAW alternatives are missing rank or score data.")
    data["RANK"] = data["RANK"].astype(int)
    data["Unit Terjual"] = pd.to_numeric(data["Unit Terjual"], errors="coerce").fillna(0)

    criteria_row, criteria_headers = find_header(raw, ("kode", "nama kriteria", "bobot"))
    criteria_code = matching_column(criteria_headers, "kode")
    weight_column = matching_column(criteria_headers, "bobot")
    if criteria_code is None or weight_column is None:
        raise ValueError("The SAW criterion weight table is incomplete.")
    weights: dict[str, float] = {}
    for _, row in raw.iloc[criteria_row + 1 :].iterrows():
        code = row.iloc[criteria_code]
        if pd.isna(code):
            if weights:
                break
            continue
        code = str(code).strip().upper()
        if code in CRITERIA:
            value = pd.to_numeric(row.iloc[weight_column], errors="coerce")
            if pd.notna(value):
                weights[code] = float(value)
    if set(weights) != set(CRITERIA):
        raise ValueError("The SAW sheet is missing one or more C1-C5 weights.")
    return data.sort_values(["RANK", "Kode Motif"]).reset_index(drop=True), weights


def load_data() -> tuple[pd.DataFrame, dict[str, float], str]:
    if embedded:
        return (
            st.session_state["_ebatik_saw_data"].copy(),
            st.session_state["_ebatik_saw_weights"].copy(),
            st.session_state.get("_ebatik_saw_source", t("snapshot")),
        )
    folder = Path(__file__).resolve().parent
    for path in (
        folder / "SPK SAW FINISH_2.xlsx",
        folder / "SPK SAW FINISH.xlsx",
        folder.parent / "SPK SAW FINISH_2.xlsx",
        folder.parent / "SPK SAW FINISH.xlsx",
    ):
        if path.is_file():
            data, weights = read_saw_workbook(path)
            return data, weights, path.name
    raise FileNotFoundError(t("fallback"))


def format_number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def number(value: float) -> str:
    return format_number(value)


def format_money(value: float) -> str:
    return f"Rp {value:,.0f}".replace(",", ".")


def localized_status(value: object) -> str:
    status = str(value).lower()
    if "top 10" in status:
        return "Sangat Direkomendasikan (Top 10)" if language == "ID" else "Highly Recommended (Top 10)"
    if "pilihan standar" in status:
        return "Pilihan Standar" if language == "ID" else "Standard Choice"
    return "Direkomendasikan" if language == "ID" else "Recommended"


def build_ranking(source: pd.DataFrame, scope: str) -> pd.DataFrame:
    selected = source.nsmallest(10, "RANK").copy() if scope == "top10" else source.copy()
    selected["Harga Standar (Rp)"] = PRICE
    selected["Nilai Standar (Rp)"] = selected["Unit Terjual"].fillna(0) * PRICE
    selected["Keterangan"] = selected["Keterangan"].map(localized_status)
    name_map = {
        "RANK": t("rank"),
        "Kode Motif": t("code"),
        "Nama Motif": t("motif"),
        "Unit Terjual": t("units"),
        "Skor Akhir (Vi)": t("score"),
        "Keterangan": t("recommendation"),
        "Harga Standar (Rp)": t("price_column"),
        "Nilai Standar (Rp)": t("value_column"),
    }
    for criterion in CRITERIA:
        name_map[criterion] = f"{criterion} — {CRITERION_NAMES[language][criterion]}"
    return selected.rename(columns=name_map)


def build_weights(weights: dict[str, float]) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                t("criterion"): code,
                t("criterion_name"): CRITERION_NAMES[language][code],
                t("criterion_type"): (
                    "Manfaat" if CRITERION_TYPES[code] == "Benefit" else "Biaya"
                ) if language == "ID" else CRITERION_TYPES[code],
                t("weight"): weights[code],
            }
            for code in CRITERIA
        ]
    )


def csv_bytes(frame: pd.DataFrame) -> bytes:
    return frame.to_csv(index=False).encode("utf-8-sig")


def xlsx_bytes(ranking: pd.DataFrame, weights: pd.DataFrame) -> bytes:
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        ranking.to_excel(writer, sheet_name="SAW Ranking", index=False)
        weights.to_excel(writer, sheet_name="SAW Criteria", index=False)
    return output.getvalue()


def standalone_sidebar() -> tuple[str, str, str]:
    with st.sidebar:
        st.markdown(
            '<div class="brand"><div class="brand-icon">✿</div>'
            '<div><b>e-Batik</b><small>UMKM Batik BI</small></div></div>',
            unsafe_allow_html=True,
        )
        st.divider()
        with st.container(border=True):
            st.caption(t("preferences"))
            language_label, language_options = st.columns([0.8, 1.2], gap="small")
            with language_label:
                st.markdown(
                    f'<div class="sidebar-preference-label">{t("language")}</div>',
                    unsafe_allow_html=True,
                )
            with language_options:
                selected_language = st.radio(
                    t("language"),
                    ["ID", "EN"],
                    index=1,
                    horizontal=True,
                    key="language_ke5",
                    label_visibility="collapsed",
                )
            st.markdown(
                f'<div class="sidebar-preference-label">{t("theme")}</div>',
                unsafe_allow_html=True,
            )
            selected_theme = st.radio(
                t("theme"),
                ["Warm Cream", "Slate Dark"],
                horizontal=True,
                key="theme_ke5",
                label_visibility="collapsed",
            )
        st.caption(t("navigation"))
        pages = ["overview", "recommendations", "buyers", "production", "reports"]
        icons = {
            "overview": "▦",
            "recommendations": "✦",
            "buyers": "◉",
            "production": "⚒",
            "reports": "▤",
        }
        if "page_navigation_ke5" not in st.session_state:
            st.session_state["page_navigation_ke5"] = "reports"
        for page in pages:
            st.button(
                f"{icons[page]}  {t(page)}",
                key=f"nav_ke5_{page}",
                type=(
                    "primary"
                    if st.session_state["page_navigation_ke5"] == page
                    else "secondary"
                ),
                use_container_width=True,
                on_click=lambda value=page: st.session_state.__setitem__(
                    "page_navigation_ke5", value
                ),
            )
        st.markdown(
            '<div class="profile"><div class="avatar">AA</div>'
            '<div><b>Arini Alufazzayan</b><small>BI &amp; Data Lead</small></div></div>',
            unsafe_allow_html=True,
        )
    return selected_language, selected_theme, st.session_state["page_navigation_ke5"]


if embedded:
    theme = st.session_state.get("theme", "Warm Cream")
    page = "reports"
else:
    language, theme, page = standalone_sidebar()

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
    [data-testid="stSidebar"] [data-testid="stVerticalBlockBorderWrapper"] {{
      background:#18243a; border-color:#2b3850; border-radius:12px;
    }}
    [data-testid="stSidebar"] [data-testid="stVerticalBlockBorderWrapper"] > div {{
      padding:.6rem .65rem !important;
    }}
    [data-testid="stSidebar"] [data-testid="stVerticalBlock"] {{ gap:.45rem; }}
    [data-testid="stSidebar"] [data-testid="stCaptionContainer"] {{ margin-bottom:0; }}
    [data-testid="stSidebar"] .sidebar-preference-label {{
      color:#f8fafc; font-size:10px; font-weight:600; line-height:1.25; padding-top:3px;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] {{
      align-items:center; gap:4px; flex-wrap:nowrap;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label {{
      max-width:100%; padding:4px 6px; border-radius:8px; color:#d7dfeb;
      white-space:nowrap !important; font-size:9px;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label p {{
      color:inherit !important; white-space:nowrap !important; font-size:9px !important;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label:has(input:checked) {{
      background:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [data-baseweb="radio"],
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label > div:first-child {{
      display:none !important;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke5_"] button {{
      justify-content:flex-start; text-align:left; white-space:normal; overflow-wrap:anywhere;
      min-height:2.05rem; padding:.35rem .5rem; border-radius:8px; font-size:9px; line-height:1.25;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke5_"] button[kind="primary"] {{
      background:#26334a; border-color:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke5_"] button[kind="secondary"] {{
      background:transparent; border-color:transparent; color:#d7dfeb;
    }}
    [data-testid="stSidebar"] .brand {{ display:flex; align-items:center; gap:9px; color:#f8fafc; }}
    [data-testid="stSidebar"] .brand-icon {{ display:grid; place-items:center; width:30px; height:30px;
      border-radius:9px; background:#f6d889; color:#17233b; }}
    [data-testid="stSidebar"] .brand b {{ display:block; font-size:13px; }}
    [data-testid="stSidebar"] .brand small {{ display:block; color:#aab6c8; font-size:8px; }}
    .profile {{ position:fixed; left:10px; bottom:10px; z-index:999; display:flex; align-items:center;
      gap:8px; width:185px; padding:8px; border-radius:11px; color:#f8fafc;
      background:#1b263b; border:1px solid #2b3850; font-size:9px; }}
    .profile small {{ display:block; color:#b7c3d4; font-size:8px; margin-top:2px; }}
    .avatar {{ width:28px; height:28px; flex:none; border-radius:50%; display:grid; place-items:center;
      background:#f6d889; color:#17233b; font-weight:700; }}
    .block-container, [data-testid="stMainBlockContainer"] {{
      max-width:none !important; padding:.9rem 1rem 1.2rem !important; min-width:0;
    }}
    [data-testid="stHeader"], [data-testid="stToolbar"], [data-testid="stDecoration"] {{
      display:none !important; height:0 !important;
    }}
    [data-testid="stMain"] h1 {{ color:var(--text); font-size:1.15rem !important; margin:0 0 .1rem !important; }}
    [data-testid="stMain"] h2, [data-testid="stMain"] h3 {{ color:var(--text); font-size:.91rem !important; }}
    [data-testid="stCaptionContainer"] {{ font-size:.68rem; line-height:1.3; }}
    [data-testid="stVerticalBlockBorderWrapper"] {{
      background:var(--card); border-color:var(--border); border-radius:12px;
    }}
    [data-testid="stMain"] [data-testid="stVerticalBlockBorderWrapper"] > div {{ padding:.6rem; }}
    .metric-card {{ min-height:78px; padding:9px 10px; border:1px solid var(--border);
      border-radius:11px; background:var(--card); box-shadow:0 2px 7px rgba(23,35,59,.04); }}
    .metric-head {{ display:flex; align-items:center; justify-content:space-between; gap:5px;
      color:var(--muted); font-size:9px; line-height:1.2; }}
    .metric-value {{ color:var(--text); font-size:17px; font-weight:750; line-height:1.2; margin-top:7px; }}
    .metric-detail {{ color:var(--muted); font-size:8px; margin-top:4px; }}
    .badge {{ background:#e4f6ed; color:#087b57; padding:2px 6px; border-radius:10px;
      font-size:8px; font-weight:700; white-space:nowrap; }}
    .report-card {{ margin:7px 0; padding:10px; border:1px solid var(--border);
      border-radius:9px; background:var(--bg); }}
    .report-card strong {{ font-size:10px; color:var(--text); }}
    .report-card small {{ display:block; color:var(--muted); font-size:8px; margin-top:3px; }}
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

try:
    data, weights, source = load_data()
except (FileNotFoundError, ValueError, KeyError, IndexError, OSError, ImportError) as error:
    st.error(str(error) if str(error) else t("fallback"))
    st.stop()

if page != "reports":
    st.title(f"e-Batik — {t(page)}")
    st.info(t("page_ready"))
else:
    data = data.copy()
    data["Unit Terjual"] = pd.to_numeric(data["Unit Terjual"], errors="coerce").fillna(0)
    top10_count = int((data["RANK"] <= 10).sum())
    report_scope = st.session_state.get("ke5_scope", "all")
    report_format = st.session_state.get("ke5_format", "csv")

    header_left, header_right = st.columns([1.7, 0.8], vertical_alignment="center")
    with header_left:
        st.title(t("title"))
        st.caption(t("subtitle"))
    with header_right:
        st.caption(f"{t('source')}: {source}")

    metrics = st.columns(4, gap="small")

    def metric_card(label: str, value: str, detail: str, badge: str = "") -> None:
        badge_html = f'<span class="badge">{escape(badge)}</span>' if badge else ""
        st.markdown(
            f"""
            <div class="metric-card">
              <div class="metric-head"><span>{escape(label)}</span>{badge_html}</div>
              <div class="metric-value">{escape(value)}</div>
              <div class="metric-detail">{escape(detail)}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    with metrics[0]:
        metric_card(t("report_count"), number(float(len(data))), t("motifs"))
    with metrics[1]:
        metric_card(t("recommended"), str(top10_count), t("snapshot"), "SAW")
    with metrics[2]:
        metric_card(t("formats"), "CSV · XLSX", t("available"))
    with metrics[3]:
        metric_card(t("standard_price"), format_money(PRICE), t("snapshot"))

    left, right = st.columns([1.45, 1], gap="small")
    with left:
        with st.container(border=True):
            st.subheader(t("report_catalogue"))
            st.caption(t("catalogue_note"))
            reports = [
                (t("all_name"), t("all_scope"), len(data)),
                (t("top_name"), t("top_scope"), top10_count),
                (t("weights_name"), t("weights_scope"), len(weights)),
            ]
            for index, (report_name, report_scope_label, row_count) in enumerate(reports):
                first, second, third = st.columns([2.5, 1.1, 0.8], vertical_alignment="center")
                with first:
                    st.markdown(
                        f'<div class="report-card"><strong>{escape(report_name)}</strong>'
                        f'<small>{escape(report_scope_label)}</small></div>',
                        unsafe_allow_html=True,
                    )
                with second:
                    st.caption(f"{number(float(row_count))} {t('rows')}")
                with third:
                    st.caption(t("ready"))

        with st.container(border=True):
            st.subheader(t("governance"))
            st.markdown(f"- {t('governance_1')}")
            st.markdown(f"- {t('governance_2')}")
            st.markdown(f"- {t('governance_3')}")

    with right:
        with st.container(border=True):
            st.subheader(t("builder"))
            st.caption(t("builder_note"))

            st.markdown(f"**{t('dataset_scope')}**")
            scope_columns = st.columns(3, gap="small")
            scope_options = [
                ("all", t("all_data")),
                ("top10", t("top10_data")),
                ("weights", t("weights_data")),
            ]
            for column, (key, label) in zip(scope_columns, scope_options):
                with column:
                    st.button(
                        label,
                        key=f"ke5_scope_{key}",
                        type="primary" if report_scope == key else "secondary",
                        use_container_width=True,
                        on_click=lambda value=key: st.session_state.__setitem__(
                            "ke5_scope", value
                        ),
                    )
            report_scope = st.session_state.get("ke5_scope", "all")

            st.markdown(f"**{t('report_format')}**")
            format_columns = st.columns(2, gap="small")
            for column, (key, label) in zip(
                format_columns, [("csv", t("csv")), ("xlsx", t("xlsx"))]
            ):
                with column:
                    st.button(
                        label,
                        key=f"ke5_format_{key}",
                        type="primary" if report_format == key else "secondary",
                        use_container_width=True,
                        on_click=lambda value=key: st.session_state.__setitem__(
                            "ke5_format", value
                        ),
                    )
            report_format = st.session_state.get("ke5_format", "csv")

            st.markdown(f"**{t('period')}**")
            st.caption(t("period_value"))

            criteria_report = build_weights(weights)
            ranking_report = build_ranking(
                data,
                "top10" if report_scope == "top10" else "all",
            )
            if report_scope == "weights":
                csv_frame = criteria_report
                file_stem = "e-batik-saw-criteria"
            else:
                csv_frame = ranking_report
                file_stem = (
                    "e-batik-saw-top10"
                    if report_scope == "top10"
                    else "e-batik-saw-full-ranking"
                )
            if report_format == "csv":
                download_data = csv_bytes(csv_frame)
                download_name = f"{file_stem}.csv"
                mime = "text/csv"
            else:
                download_data = xlsx_bytes(ranking_report, criteria_report)
                download_name = f"{file_stem}.xlsx"
                mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            st.download_button(
                t("download"),
                data=download_data,
                file_name=download_name,
                mime=mime,
                type="primary",
                use_container_width=True,
            )
            st.caption(
                f"{len(csv_frame)} {t('rows')} · {t('format')}: "
                f"{report_format.upper()} · {t('source')}: {source}"
            )