from __future__ import annotations

import base64
from html import escape
import json
import re
import runpy
import zlib
from pathlib import Path
from zipfile import BadZipFile

import pandas as pd
import plotly.graph_objects as go
import streamlit as st


st.set_page_config(
    page_title="e-Batik | UMKM Batik BI",
    page_icon="🧵",
    layout="wide",
    initial_sidebar_state="expanded",
)

PRICE = 60_000
CRITERIA = ["C1", "C2", "C3", "C4", "C5"]
WEIGHTS = {"C1": 0.25, "C2": 0.25, "C3": 0.20, "C4": 0.15, "C5": 0.15}
DEFAULT_WEIGHTS = WEIGHTS.copy()
CRITERION_NAMES = {
    "ID": {
        "C1": "Kualitas Kain & Pewarnaan",
        "C2": "Kerumitan & Estetika Motif",
        "C3": "Kerapian Cap / Pengerjaan",
        "C4": "Estimasi Lama Pengerjaan",
        "C5": "Popularitas / Minat Pembeli",
    },
    "EN": {
        "C1": "Fabric & Dye Quality",
        "C2": "Motif Complexity & Aesthetics",
        "C3": "Stamping / Craftsmanship",
        "C4": "Estimated Production Time",
        "C5": "Popularity / Buyer Interest",
    },
}

TEXT = {
    "ID": {
        "overview": "Overview Dashboard",
        "recommendations": "Best-Selling & Recommendations",
        "buyers": "Transaction & Buyer Insights",
        "production": "Cost & Production Performance",
        "reports": "Reports & Export",
        "language": "Bahasa",
        "theme": "Tema",
        "preferences": "Preferensi Tampilan",
        "navigation": "Menu Navigasi",
        "cream": "Warm Cream",
        "dark": "Slate Dark",
        "profile_role": "BI & Data Lead",
        "dashboard_title": "e-Batik — Dashboard Penjualan & Motif Terlaris",
        "dashboard_subtitle": "Permintaan produk, peringkat SAW, dan rekomendasi motif batik",
        "snapshot_note": "Data motif, skor SAW, dan jumlah terjual bersumber dari workbook. Harga standar ditetapkan Rp60.000/pcs.",
        "scope": "Periode / cakupan",
        "scope_all": "Semua motif · snapshot SAW",
        "scope_top10": "10 motif teratas · snapshot SAW",
        "refresh": "Muat ulang",
        "export": "Export CSV",
        "best_seller": "Top #1 Best Seller",
        "sales_value": "Volume Penjualan / Nilai Standar",
        "active_buyers": "Active Buyers / Top 10 Recommended",
        "top3_share": "Pangsa Top 3",
        "rank_score": "peringkat #1 · Skor Vi",
        "pcs_share": "pcs · pangsa terjual",
        "motif_count": "motif",
        "total_units": "pcs tercatat",
        "buyer_data_missing": "Data pembeli tidak tersedia",
        "top3_units": "pcs dari 3 motif teratas",
        "ranking_title": "Peringkat Motif Batik Terlaris & Rekomendasi",
        "ranking_caption": "Peringkat SAW dan unit terjual · harga standar Rp60.000/pcs",
        "rank": "Rank",
        "code": "Kode Motif",
        "motif": "Nama Motif",
        "price": "Harga",
        "score": "Skor Vi",
        "recommendation": "Rekomendasi",
        "standard_status": "Pilihan Standar",
        "units": "Unit",
        "revenue": "Nilai",
        "technique": "Teknik",
        "technique_cap": "Batik Cap",
        "technique_contemporary": "Batik Kontemporer",
        "technique_coastal": "Batik Pesisir",
        "badge_top10": "Top 10 Rekomendasi",
        "badge_buyer_missing": "Pembeli: n/a",
        "top10_status": "Sangat Direkomendasikan (Top 10)",
        "recommended_status": "Direkomendasikan",
        "score_chart": "Perbandingan Penjualan & Permintaan",
        "score_chart_caption": "Skor SAW (0–100) · unit terjual ditampilkan di kanan",
        "criterion_weights": "Bobot kriteria dari Excel",
        "score_axis": "Skor SAW",
        "donut_title": "Pangsa Penjualan per Varian Batik",
        "donut_caption": "Porsi unit terjual antar motif · 6 teratas dan motif lainnya",
        "other_motifs": "Motif lainnya",
        "total_units_center": "Total Unit",
        "insights_title": "Best-Seller Recommendation Insights",
        "key_driver": "Pendorong Kinerja Utama",
        "top_insight": "**{name}** berada di peringkat #1 dengan skor SAW **{score:.3f}** dan tercatat terjual **{units} pcs**.",
        "priority_title": "Prioritas Produksi & Stok",
        "priority_text": "Prioritaskan **{name}** untuk katalog unggulan. Periksa stok aktual sebelum merencanakan restock.",
        "top10_insight": "{count} motif termasuk rekomendasi sangat tinggi (Top 10) berdasarkan hasil SAW.",
        "price_note": "Harga standar semua motif dikunci pada **{price}/pcs** untuk menghitung estimasi nilai.",
        "stock_note": "Data stok dan pembeli tidak tersedia; nilai memakai unit terjual × harga standar.",
        "source_file": "Sumber data",
        "source_upload": "Workbook Excel",
        "source_fallback": "Dataset SAW fallback bawaan",
        "fallback_notice": "Workbook tidak ditemukan atau tidak dapat dibaca. Dashboard menggunakan fallback SAW bawaan.",
        "workbook_error": "Workbook ditemukan tetapi format sheet SAW tidak dapat dibaca; fallback SAW bawaan digunakan. Detail: {error}",
        "source_note": "Workbook SAW",
        "coming_soon": "Halaman ini disiapkan untuk tahap berikutnya.",
        "placeholder_desc": "Navigasi sudah aktif. Konten analitik untuk bagian ini akan ditambahkan bertahap tanpa mengubah sumber data SAW.",
        "next_step": "Tahap berikutnya",
        "planned": {
            "recommendations": "Filter teknik, daftar rekomendasi, bobot kriteria, dan antrean prioritas.",
            "buyers": "Analisis transaksi dan segmen pembeli setelah data POS tersedia.",
            "production": "Simulasi biaya, margin, dan kinerja produksi workshop.",
            "reports": "Pembuat laporan dan pilihan ekspor dataset.",
        },
        "period_note": "Workbook merupakan snapshot dan tidak memiliki tanggal transaksi; pilihan cakupan menampilkan seluruh motif atau Top 10.",
    },
    "EN": {
        "overview": "Overview Dashboard",
        "recommendations": "Best-Selling & Recommendations",
        "buyers": "Transaction & Buyer Insights",
        "production": "Cost & Production Performance",
        "reports": "Reports & Export",
        "language": "Language",
        "theme": "Theme",
        "preferences": "Display Preferences",
        "navigation": "Navigation",
        "cream": "Warm Cream",
        "dark": "Slate Dark",
        "profile_role": "BI & Data Lead",
        "dashboard_title": "e-Batik — Batik Sales & Best-Seller Dashboard",
        "dashboard_subtitle": "Product Demand, Buyer Segmentation & Best-Selling Recommendations",
        "snapshot_note": "Motif, SAW score, and sold quantities are sourced from the workbook. Standard price is fixed at Rp60,000/piece.",
        "scope": "Period / scope",
        "scope_all": "All SAW motifs",
        "scope_top10": "Top 10 motifs · SAW snapshot",
        "refresh": "Refresh",
        "export": "Export CSV",
        "best_seller": "Top #1 Best Seller",
        "sales_value": "Sales Volume",
        "active_buyers": "Active Buyers / Top 10 Recommended",
        "top3_share": "Top 3 Share",
        "rank_score": "rank #1 · Vi score",
        "pcs_share": "pcs · share of units",
        "motif_count": "motifs",
        "total_units": "pcs recorded",
        "buyer_data_missing": "Buyer data unavailable",
        "top3_units": "pcs across the top 3 motifs",
        "ranking_title": "Best-Selling Batik Ranking & Recommendation",
        "ranking_caption": "SAW ranking and standard value per motif · fixed Rp60,000/piece",
        "rank": "Rank",
        "code": "Motif Code",
        "motif": "Motif Name",
        "price": "Price",
        "score": "Score Vi",
        "recommendation": "Recommendation",
        "standard_status": "Standard Choice",
        "units": "Units",
        "revenue": "Value",
        "technique": "Technique",
        "technique_cap": "Batik Cap",
        "technique_contemporary": "Contemporary Batik",
        "technique_coastal": "Coastal Batik",
        "badge_top10": "Top 10 Recommended",
        "badge_buyer_missing": "Buyers: n/a",
        "top10_status": "Highly Recommended (Top 10)",
        "recommended_status": "Recommended",
        "score_chart": "Sales & Demand Comparison",
        "score_chart_caption": "SAW score (0–100) · units sold shown on the right",
        "criterion_weights": "Excel criterion weights",
        "score_axis": "SAW score",
        "donut_title": "Sales Share by Batik Variant",
        "donut_caption": "Share of sold units by motif · top 6 and all remaining motifs",
        "other_motifs": "Other motifs",
        "total_units_center": "Total Units",
        "insights_title": "Best-Seller Recommendation Insights",
        "key_driver": "Key Performance Driver",
        "top_insight": "**{name}** ranks #1 with a SAW score of **{score:.3f}** and **{units} pcs** recorded as sold.",
        "priority_title": "Production & Stock Priority",
        "priority_text": "Prioritize **{name}** for the featured catalog. Confirm inventory before planning a restock.",
        "top10_insight": "{count} motifs are in the highly recommended Top 10 based on SAW results.",
        "price_note": "The standard price for every motif is fixed at **{price}/piece** for estimated value calculations.",
        "stock_note": "Stock and buyer records are unavailable; value uses sold units × standard price.",
        "source_file": "Data source",
        "source_upload": "Excel workbook",
        "source_fallback": "Built-in SAW fallback dataset",
        "fallback_notice": "The workbook was not found or could not be read. The dashboard is using its built-in SAW fallback.",
        "workbook_error": "A workbook was found, but its SAW sheet could not be read; built-in fallback is being used. Details: {error}",
        "source_note": "SAW workbook",
        "coming_soon": "This page is prepared for the next implementation stage.",
        "placeholder_desc": "Navigation is active. Analytics for this section will be added incrementally without changing the SAW data source.",
        "next_step": "Next step",
        "planned": {
            "recommendations": "Technique filters, recommendation list, criterion weights, and priority queue.",
            "buyers": "Transaction and buyer-segment analysis when POS data is available.",
            "production": "Workshop cost, margin, and production performance simulation.",
            "reports": "Report builder and dataset export options.",
        },
        "period_note": "The workbook is a snapshot without transaction dates; scope switches between all motifs and the Top 10.",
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
        "insight": "#F7F4ED",
        "insight_green": "#EAF7EF",
        "insight_border": "#E8DFCB",
        "insight_green_border": "#CFE9D8",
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
        "insight": "#273449",
        "insight_green": "#153B32",
        "insight_border": "#475569",
        "insight_green_border": "#256D51",
    },
}

# Compressed source snapshot keeps the app usable when the Excel workbook is absent.
_FALLBACK_SAW_B64 = (
    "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"
)

FALLBACK_COLUMNS = [
    "Kode Motif",
    "Nama Motif",
    "Unit Terjual",
    *CRITERIA,
    "Skor Akhir (Vi)",
    "RANK",
    "Keterangan",
]


def t(key: str, **kwargs: object) -> str:
    return TEXT[language][key].format(**kwargs)


def normalize_header(value: object) -> str:
    if pd.isna(value):
        return ""
    return re.sub(r"\s+", " ", str(value).strip().lower())


def find_header_row(raw: pd.DataFrame, must_contain: tuple[str, ...]) -> tuple[int, dict[str, int]]:
    for row_index, row in raw.iterrows():
        headers = {normalize_header(value): column for column, value in row.items()}
        joined = " | ".join(headers)
        if all(token in joined for token in must_contain):
            return int(row_index), headers
    raise ValueError(f"Could not find header containing {must_contain}.")


def matching_column(headers: dict[str, int], token: str) -> int | None:
    for header, column in headers.items():
        if header == token or header.startswith(token + " ") or header.startswith(token + " ("):
            return column
    return None


def canonical_recommendation(status: object, rank: int) -> str:
    normalized = str(status).strip().lower()
    if rank <= 10 or "top 10" in normalized:
        return "sangat Direkomendasikan (top 10)"
    if "pilihan standar" in normalized:
        return "Pilihan Standar"
    if "direkomendasikan" in normalized:
        return "Direkomendasikan"
    return str(status).strip() or "Direkomendasikan"


def read_saw_workbook(source: object) -> pd.DataFrame:
    excel = pd.ExcelFile(source)
    if "SAW" not in excel.sheet_names:
        raise ValueError("Workbook must contain a 'SAW' sheet.")
    raw = pd.read_excel(excel, sheet_name="SAW", header=None)
    criteria_row, criteria_headers = find_header_row(
        raw, ("kode", "nama kriteria", "bobot")
    )
    criteria_code_column = matching_column(criteria_headers, "kode")
    weight_column = matching_column(criteria_headers, "bobot")
    if criteria_code_column is None or weight_column is None:
        raise ValueError("Criteria table must include criterion codes and weights.")
    criterion_weights: dict[str, float] = {}
    for _, row in raw.iloc[criteria_row + 1 :].iterrows():
        code = row.iloc[criteria_code_column] if criteria_code_column < len(row) else None
        if pd.isna(code):
            if criterion_weights:
                break
            continue
        code = str(code).strip().upper()
        if code in CRITERIA:
            weight = pd.to_numeric(row.iloc[weight_column], errors="coerce")
            if pd.notna(weight):
                criterion_weights[code] = float(weight)
    if set(criterion_weights) != set(CRITERIA):
        raise ValueError("Criteria table must contain the C1-C5 weights.")

    alternative_row, alternative_headers = find_header_row(
        raw, ("kode motif", "nama motif", "c1")
    )
    ranking_row, ranking_headers = find_header_row(
        raw, ("kode motif", "skor akhir", "rank")
    )

    code_column = matching_column(alternative_headers, "kode motif")
    name_column = matching_column(alternative_headers, "nama motif")
    units_column = next(
        (column for header, column in alternative_headers.items() if "terjual" in header or "unit" in header),
        None,
    )
    criterion_columns = {
        criterion: matching_column(alternative_headers, criterion.lower())
        for criterion in CRITERIA
    }
    if code_column is None or name_column is None or any(
        column is None for column in criterion_columns.values()
    ):
        raise ValueError("Alternative table must include motif code, name, and C1-C5.")

    alternatives: list[dict[str, object]] = []
    for _, row in raw.iloc[alternative_row + 1 :].iterrows():
        code = row.iloc[code_column] if code_column < len(row) else None
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if alternatives:
                break
            continue
        record: dict[str, object] = {
            "Kode Motif": str(code).strip(),
            "Nama Motif": str(row.iloc[name_column]).strip(),
            "Unit Terjual": (
                pd.to_numeric(row.iloc[units_column], errors="coerce")
                if units_column is not None
                else float("nan")
            ),
        }
        for criterion, column in criterion_columns.items():
            assert column is not None
            record[criterion] = pd.to_numeric(row.iloc[column], errors="coerce")
        alternatives.append(record)
    if not alternatives:
        raise ValueError("No motif alternatives found in the SAW sheet.")

    result_code_column = matching_column(ranking_headers, "kode motif")
    score_column = matching_column(ranking_headers, "skor akhir")
    rank_column = matching_column(ranking_headers, "rank")
    if result_code_column is None or score_column is None or rank_column is None:
        raise ValueError("Ranking table must include motif code, final score, and rank.")
    recommendation_column = next(
        (column for header, column in ranking_headers.items() if "keterangan" in header),
        None,
    )

    results: dict[str, dict[str, object]] = {}
    for _, row in raw.iloc[ranking_row + 1 :].iterrows():
        code = row.iloc[result_code_column] if result_code_column < len(row) else None
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if results:
                break
            continue
        code = str(code).strip()
        results[code] = {
            "Skor Akhir (Vi)": pd.to_numeric(row.iloc[score_column], errors="coerce"),
            "RANK": pd.to_numeric(row.iloc[rank_column], errors="coerce"),
            "Keterangan": (
                str(row.iloc[recommendation_column]).strip()
                if recommendation_column is not None
                and pd.notna(row.iloc[recommendation_column])
                else ""
            ),
        }
    if not results:
        raise ValueError("No SAW rankings found in the workbook.")

    data = pd.DataFrame(alternatives).merge(
        pd.DataFrame([{"Kode Motif": code, **values} for code, values in results.items()]),
        on="Kode Motif",
        how="left",
        validate="one_to_one",
    )
    data["Skor Akhir (Vi)"] = pd.to_numeric(data["Skor Akhir (Vi)"], errors="coerce")
    data["RANK"] = pd.to_numeric(data["RANK"], errors="coerce")
    if data["Skor Akhir (Vi)"].isna().any() or data["RANK"].isna().any():
        raise ValueError("One or more alternatives have no SAW score or rank.")
    data["RANK"] = data["RANK"].astype(int)
    data["Keterangan"] = [
        canonical_recommendation(status, int(rank))
        for status, rank in zip(data["Keterangan"], data["RANK"])
    ]
    data["Harga Standar (Rp)"] = PRICE
    data["Nilai Standar (Rp)"] = data["Unit Terjual"] * PRICE
    data = data.sort_values(["RANK", "Kode Motif"]).reset_index(drop=True)
    data.attrs["criterion_weights"] = criterion_weights
    return data


def fallback_data() -> pd.DataFrame:
    rows = json.loads(zlib.decompress(base64.b64decode(_FALLBACK_SAW_B64)))
    data = pd.DataFrame(rows, columns=FALLBACK_COLUMNS)
    data["RANK"] = data["RANK"].astype(int)
    data["Keterangan"] = [
        canonical_recommendation(status, int(rank))
        for status, rank in zip(data["Keterangan"], data["RANK"])
    ]
    data["Harga Standar (Rp)"] = PRICE
    data["Nilai Standar (Rp)"] = data["Unit Terjual"] * PRICE
    data = data.sort_values(["RANK", "Kode Motif"]).reset_index(drop=True)
    data.attrs["criterion_weights"] = DEFAULT_WEIGHTS.copy()
    return data


def workbook_candidates() -> list[Path]:
    folder = Path(__file__).resolve().parent
    return [
        folder / "SPK SAW FINISH_2.xlsx",
        folder / "SPK SAW FINISH.xlsx",
        folder.parent / "SPK SAW FINISH_2.xlsx",
        folder.parent / "SPK SAW FINISH.xlsx",
    ]


def load_data() -> tuple[pd.DataFrame, str, str | None]:
    errors: list[str] = []
    for path in workbook_candidates():
        if not path.is_file():
            continue
        try:
            return read_saw_workbook(path), path.name, None
        except (ValueError, KeyError, IndexError, OSError, ImportError, BadZipFile) as error:
            errors.append(f"{path.name}: {error}")
    detail = "; ".join(errors) if errors else None
    return fallback_data(), t("source_fallback"), detail


def format_idr(value: float) -> str:
    return f"Rp {value:,.0f}".replace(",", ".")


def format_number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def compact_idr(value: float) -> str:
    if value >= 1_000_000:
        amount = value / 1_000_000
        if language == "ID":
            return f"Rp {amount:.1f}".replace(".", ",") + " jt"
        return f"Rp {amount:.1f}M"
    return format_idr(value)


def classify_technique(name: object) -> str:
    normalized = str(name).lower()
    if "kontemporer" in normalized:
        return t("technique_contemporary")
    if "cap" in normalized:
        return t("technique_cap")
    return t("technique_coastal")


def short_motif_name(name: object, limit: int = 24) -> str:
    short_name = str(name).strip()
    for prefix in (
        "Batik Cap Kontemporer Motif ",
        "Batik Cap Kontemporer ",
        "Batik Kontemporer Motif ",
        "Batik Kontemporer ",
        "Batik Cap Motif ",
        "Batik Cap ",
        "Batik ",
    ):
        if short_name.lower().startswith(prefix.lower()):
            short_name = short_name[len(prefix) :]
            break
    return short_name if len(short_name) <= limit else f"{short_name[:limit - 1]}…"


def metric_card(label: str, value: str, detail: str, badge: str = "", leader: bool = False) -> None:
    badge_html = f'<span class="metric-badge">{escape(badge)}</span>' if badge else ""
    leader_class = " metric-leader" if leader else ""
    st.markdown(
        f"""
        <div class="metric-card{leader_class}">
            <div class="metric-head">
                <span class="metric-label">{escape(label)}</span>
                {badge_html}
            </div>
            <div class="metric-value">{escape(value)}</div>
            <div class="metric-detail">{escape(detail)}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def local_recommendation(rank: int, source_status: object = "") -> str:
    status = canonical_recommendation(source_status, rank)
    if "top 10" in status.lower():
        return t("top10_status")
    if status == "Pilihan Standar":
        return t("standard_status")
    return t("recommended_status")


def export_view(source: pd.DataFrame) -> pd.DataFrame:
    exported = source.copy()
    exported["Keterangan"] = [
        local_recommendation(int(rank), status)
        for rank, status in zip(exported["RANK"], exported["Keterangan"])
    ]
    exported["Harga Standar (Rp)"] = PRICE
    exported["Nilai Standar (Rp)"] = exported["Unit Terjual"] * PRICE
    return exported


language = st.session_state.get("language", "EN")

with st.sidebar:
    st.markdown(
        """
        <div class="brand-lockup">
            <div class="brand-mark">✿</div>
            <div><div class="brand-name">e-Batik</div><div class="brand-subtitle">UMKM Batik BI</div></div>
        </div>
        """,
        unsafe_allow_html=True,
    )
    st.markdown("---")
    with st.container(border=True):
        st.caption(t("preferences"))
        language_label, language_options = st.columns([0.8, 1.2], gap="small")
        with language_label:
            st.markdown(
                f'<div class="sidebar-preference-label">{t("language")}</div>',
                unsafe_allow_html=True,
            )
        with language_options:
            language = st.radio(
                t("language"),
                ["ID", "EN"],
                index=1,
                horizontal=True,
                key="language",
                label_visibility="collapsed",
            )
        st.markdown(
            f'<div class="sidebar-preference-label">{t("theme")}</div>',
            unsafe_allow_html=True,
        )
        theme_label = st.radio(
            t("theme"),
            ["Warm Cream", "Slate Dark"],
            horizontal=True,
            format_func=lambda value: (
                TEXT[language]["cream"] if value == "Warm Cream" else TEXT[language]["dark"]
            ),
            key="theme",
        )

    colors = THEMES[theme_label]
    st.markdown("---")
    page_keys = ["overview", "recommendations", "buyers", "production", "reports"]
    page_icons = {
        "overview": "▦",
        "recommendations": "✦",
        "buyers": "◉",
        "production": "⚒",
        "reports": "▤",
    }
    st.caption(t("navigation"))
    if "page_navigation" not in st.session_state:
        st.session_state["page_navigation"] = "overview"
    for page_key in page_keys:
        st.button(
            f"{page_icons[page_key]}  {t(page_key)}",
            key=f"nav_{page_key}",
            type=(
                "primary"
                if st.session_state["page_navigation"] == page_key
                else "secondary"
            ),
            use_container_width=True,
            on_click=lambda page=page_key: st.session_state.__setitem__(
                "page_navigation", page
            ),
        )
    selected_page = st.session_state["page_navigation"]
    st.markdown(
        """
        <div class="profile-card">
            <div class="profile-avatar">AA</div>
            <div><div class="profile-name">Arini Alufazzayan</div>
            <div class="profile-role">BI &amp; Data Lead</div></div>
        </div>
        """,
        unsafe_allow_html=True,
    )

st.markdown(
    f"""
    <style>
    :root {{
      --app-bg: {colors['background']};
      --app-card: {colors['card']};
      --app-border: {colors['border']};
      --app-text: {colors['text']};
      --app-muted: {colors['muted']};
      --app-accent: {colors['accent']};
      --app-green: {colors['green']};
      --insight-bg: {colors['insight']};
      --insight-green-bg: {colors['insight_green']};
      --insight-border: {colors['insight_border']};
      --insight-green-border: {colors['insight_green_border']};
    }}
    .stApp {{ min-height:100vh; background:var(--app-bg); color:var(--app-text); }}
    [data-testid="stAppViewContainer"] {{
        overflow-x:auto !important; overflow-y:auto !important; overscroll-behavior:contain;
    }}
    [data-testid="stMain"], [data-testid="stMainBlockContainer"] {{ min-width:0; }}
    [data-testid="stSidebar"], [data-testid="stSidebar"] > div:first-child {{
        width: 220px !important; min-width: 220px !important; max-width: 220px !important;
        background: #10182b; border-right: 1px solid #253149;
    }}
    [data-testid="stSidebar"] [data-testid="stSidebarUserContent"] {{
        padding: .8rem .65rem 5.5rem !important;
    }}
    [data-testid="stSidebar"] [data-testid="stMarkdownContainer"] p,
    [data-testid="stSidebar"] [data-testid="stWidgetLabel"] p {{ color: #f8fafc; }}
    [data-testid="stSidebar"] [data-testid="stCaptionContainer"] {{
        color: #aab6c8; font-size:9px; line-height:1.3;
    }}
    [data-testid="stSidebar"] [data-testid="stWidgetLabel"] p {{
        font-size:10px; line-height:1.25; white-space:normal;
    }}
    [data-testid="stSidebar"] [data-testid="stVerticalBlockBorderWrapper"] {{
        background: #18243a; border-color: #2b3850; border-radius: 12px;
    }}
    [data-testid="stSidebar"] [data-testid="stVerticalBlockBorderWrapper"] > div {{
        padding: .6rem .65rem !important;
    }}
    [data-testid="stSidebar"] [data-testid="stVerticalBlock"] {{ gap: .45rem; }}
    [data-testid="stSidebar"] [data-testid="stCaptionContainer"] {{ margin-bottom: 0; }}
    [data-testid="stSidebar"] .sidebar-preference-label {{
        color: #f8fafc; font-size: 10px; font-weight: 600; line-height: 1.25;
        padding-top: 3px;
    }}
    [data-testid="stSidebar"] hr {{ border-color: #2b3850; margin: .55rem 0; }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] {{
        align-items:center; gap:4px; flex-wrap:nowrap;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label {{
        box-sizing:border-box; max-width:100%; min-width:0; width:auto;
        border-radius:8px; padding:4px 6px; color:#d7dfeb;
        font-size:9px; line-height:1.2; white-space:nowrap !important;
        overflow-wrap:anywhere; transition:background .15s ease;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label:has(input:checked) {{
        background: #26334a; color: #fff;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label p {{
        color:inherit !important; font-size:9px !important; line-height:1.2 !important;
        white-space:nowrap !important; overflow-wrap:normal;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [data-baseweb="radio"],
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label > div:first-child {{
        display:none !important;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_"] button {{
        justify-content:flex-start; text-align:left; white-space:normal;
        overflow-wrap:anywhere; min-height:2.05rem; padding:.35rem .5rem;
        border-radius:8px; font-size:9px; line-height:1.25;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_"] button[kind="primary"] {{
        background:#26334a; border-color:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_"] button[kind="secondary"] {{
        background:transparent; border-color:transparent; color:#d7dfeb;
    }}
    .metric-card {{
        height: 78px; padding: 8px 9px 7px; overflow: hidden;
        background: var(--app-card); border: 1px solid var(--app-border);
        border-radius: 11px; box-shadow: 0 2px 7px rgba(23,35,59,.04);
    }}
    .metric-leader {{ border-color: #e8c982; }}
    .metric-head {{ display:flex; align-items:center; justify-content:space-between; gap:4px; min-height:17px; }}
    .metric-label {{ color:var(--app-muted); font-size:9px; font-weight:600; line-height:1.15; }}
    .metric-badge {{ color:#087b57; background:#e4f6ed; border-radius:10px; padding:2px 5px;
        font-size:8px; font-weight:700; white-space:nowrap; }}
    .metric-value {{ color:var(--app-text); font-size:clamp(13px, 1.2vw, 17px); font-weight:750;
        line-height:1.17; margin-top:5px; overflow:hidden; text-overflow:ellipsis;
        display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }}
    .metric-detail {{ color:var(--app-muted); font-size:8px; line-height:1.2; margin-top:4px;
        overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }}
    [data-testid="stPlotlyChart"], [data-testid="stDataFrame"] {{
        background: var(--app-card); border: 1px solid var(--app-border); border-radius: 13px;
        padding: 4px; box-shadow: 0 2px 8px rgba(23,35,59,.035);
    }}
    [data-testid="stDataFrame"] [data-testid="stElementToolbar"],
    [data-testid="stDataFrame"] [data-testid="stDataFrameToolbar"] {{
        display:none !important;
    }}
    [data-testid="stVerticalBlockBorderWrapper"] {{
        background: var(--app-card); border-color: var(--app-border); border-radius: 11px;
    }}
    [data-testid="stMain"] [data-testid="stVerticalBlockBorderWrapper"] > div {{
        padding: .5rem .55rem;
    }}
    [data-testid="stVerticalBlockBorderWrapper"] [data-testid="stDataFrame"],
    [data-testid="stVerticalBlockBorderWrapper"] [data-testid="stPlotlyChart"] {{
        border: 0; box-shadow: none; padding: 0; background: transparent;
    }}
    .block-container, [data-testid="stMainBlockContainer"] {{
        padding: .95rem .85rem 1rem !important; max-width: none !important;
    }}
    [data-testid="stHeader"], [data-testid="stToolbar"], [data-testid="stDecoration"] {{
        display: none !important; height: 0 !important;
    }}
    [data-testid="stMain"] h1 {{
        color: var(--app-text); font-size: 1rem !important; margin-bottom: .08rem !important;
        line-height: 1.2;
    }}
    [data-testid="stMain"] h2, [data-testid="stMain"] h3 {{
        color: var(--app-text); letter-spacing: -.015em; font-size: .8rem !important;
    }}
    [data-testid="stCaptionContainer"] {{ font-size: .65rem; line-height:1.25; }}
    [data-testid="stDownloadButton"] button, [data-testid="stButton"] button {{
        border-radius: 8px; font-weight: 600; min-height: 2.05rem; padding:.2rem .45rem;
    }}
    [data-testid="stDownloadButton"] button[kind="primary"] {{
        background: #111a36; color: #fff; border: 0;
    }}
    [data-testid="stMain"] [data-testid="stSelectbox"] {{ padding-top: .1rem; }}
    [data-testid="stMain"] [data-testid="stSelectbox"] div[data-baseweb="select"] > div {{
        min-height:2.05rem; font-size:9px;
    }}
    [data-testid="stMain"] [data-testid="stRadio"] [role="radiogroup"] {{
        gap: .35rem; flex-wrap: wrap;
    }}
    .brand-lockup {{ display:flex; align-items:center; gap:8px; padding:1px 2px 5px; }}
    .brand-mark {{ width:28px; height:28px; display:flex; align-items:center; justify-content:center;
        border-radius:8px; background:#f6d889; color:#17233b; font-size:15px; }}
    .brand-name {{ color:#f8fafc; font-size:13px; font-weight:750; line-height:1.2; }}
    .brand-subtitle {{ color:#aab6c8; font-size:8px; margin-top:2px; }}
    .profile-card {{ display:flex; align-items:center; gap:10px; background:#1b263b;
        position:fixed; left:9px; bottom:10px; width:150px; z-index:999;
        border:1px solid #2b3850; padding:8px; border-radius:10px; color:#f8fafc; }}
    .profile-avatar {{ display:flex; align-items:center; justify-content:center; width:28px; height:28px;
        border-radius:50%; background:#f6d889; color:#17233b; font-weight:700; font-size:9px; }}
    .profile-name {{ font-size:9px; font-weight:700; line-height:1.35; }}
    .profile-role {{ color:#b7c3d4; font-size:8px; }}
    .insight-box {{ padding:9px 10px; margin:4px 0 7px; border:1px solid var(--insight-border);
        border-radius:9px; background:var(--insight-bg); }}
    .insight-priority {{ background:var(--insight-green-bg); border-color:var(--insight-green-border); }}
    .insight-heading {{ display:flex; align-items:center; gap:6px; color:#b66b14;
        font-size:9px; font-weight:700; margin-bottom:5px; }}
    .insight-priority .insight-heading {{ color:#087b57; }}
    .insight-icon {{ display:inline-flex; align-items:center; justify-content:center;
        width:16px; height:16px; border-radius:50%; background:#fff; font-size:10px; }}
    .insight-copy {{ color:var(--app-text); font-size:9px; line-height:1.4; }}
    .insight-note {{ color:var(--app-muted); font-size:8px; line-height:1.3; margin-top:5px; }}
    .placeholder-card {{ border:1px solid var(--app-border); border-radius:14px;
        background:var(--app-card); padding:22px; }}
    @media (max-width: 900px) {{
        [data-testid="stSidebar"], [data-testid="stSidebar"] > div:first-child {{
            width:205px !important; min-width:205px !important; max-width:205px !important;
        }}
        .profile-card {{ width:185px; }}
        .block-container, [data-testid="stMainBlockContainer"] {{ padding:.7rem .55rem !important; }}
        .metric-card {{ height:74px; padding:6px; }}
        .metric-value {{ font-size:11px; }}
        .insight-box {{ padding:7px; }}
        .insight-copy {{ font-size:8px; }}
    }}
    </style>
    """,
    unsafe_allow_html=True,
)

df, data_source, load_error = load_data()
WEIGHTS = df.attrs.get("criterion_weights", DEFAULT_WEIGHTS.copy())
st.session_state["_ebatik_saw_data"] = df.copy()
st.session_state["_ebatik_saw_weights"] = WEIGHTS.copy()
st.session_state["_ebatik_saw_source"] = data_source
if load_error:
    st.warning(t("workbook_error", error=load_error))
elif data_source == t("source_fallback"):
    st.info(t("fallback_notice"))

df["Harga Standar (Rp)"] = PRICE
df["Nilai Standar (Rp)"] = df["Unit Terjual"] * PRICE
top10 = df.nsmallest(10, "RANK")
top3 = df.nsmallest(3, "RANK")
top_motif = df.loc[df["RANK"].idxmin()]
total_units = float(df["Unit Terjual"].fillna(0).sum())
total_value = total_units * PRICE
top10_count = int((df["RANK"] <= 10).sum())
top_motif_units = float(top_motif["Unit Terjual"]) if pd.notna(top_motif["Unit Terjual"]) else 0
top_motif_share = top_motif_units / total_units if total_units else 0
top3_units = float(top3["Unit Terjual"].fillna(0).sum())
top3_share = top3_units / total_units if total_units else 0

st.session_state["_ebatik_page_embedded"] = selected_page in {
    "recommendations",
    "buyers",
    "production",
    "reports",
}

if selected_page == "overview":
    header_title, controls = st.columns([1.65, 1.25], vertical_alignment="center")
    with header_title:
        st.title(t("dashboard_title"))
        st.caption(t("dashboard_subtitle"))
    with controls:
        scope_col, refresh_col, export_col = st.columns(
            [1.7, 0.3, 1.0], vertical_alignment="center"
        )
        with scope_col:
            scope = st.selectbox(
                t("scope"),
                ["all", "top10"],
                format_func=lambda value: t("scope_all" if value == "all" else "scope_top10"),
                label_visibility="collapsed",
                key="overview_scope",
            )
        with refresh_col:
            if st.button("↻", use_container_width=True, help=t("refresh")):
                st.rerun()
        with export_col:
            export_data = export_view(df)
            st.download_button(
                t("export"),
                data=export_data.to_csv(index=False).encode("utf-8-sig"),
                file_name="e-batik-saw-overview.csv",
                mime="text/csv",
                use_container_width=True,
                type="primary",
            )
    view_df = top10.copy() if scope == "top10" else df.copy()
    view_top3 = view_df.nsmallest(3, "RANK")
    view_units = float(view_df["Unit Terjual"].fillna(0).sum())
    view_value = view_units * PRICE
    view_share = (
        float(view_top3["Unit Terjual"].fillna(0).sum()) / view_units if view_units else 0
    )

    metric_cols = st.columns(4, gap="small")
    with metric_cols[0]:
        metric_card(
            t("best_seller"),
            short_motif_name(top_motif["Nama Motif"], 27),
            f"{top_motif['Kode Motif']} · {format_number(top_motif_units)} pcs · {top_motif_share:.1%}",
            f"Vi {top_motif['Skor Akhir (Vi)']:.3f}",
            leader=True,
        )
    with metric_cols[1]:
        metric_card(
            t("sales_value"),
            compact_idr(view_value),
            f"{len(view_df)} {t('motif_count')} · {format_idr(PRICE)}/pcs",
            f"{format_number(view_units)} pcs",
        )
    with metric_cols[2]:
        metric_card(
            t("active_buyers"),
            f"— / {top10_count}",
            t("buyer_data_missing"),
            t("badge_top10"),
        )
    with metric_cols[3]:
        metric_card(
            t("top3_share"),
            f"{view_share:.1%}",
            t("top3_units"),
            f"{format_number(float(view_top3['Unit Terjual'].fillna(0).sum()))} pcs",
        )

    left, right = st.columns([1.62, 1], gap="small")
    with left:
        with st.container(border=True):
            title_col, count_col = st.columns([4, 1], vertical_alignment="center")
            with title_col:
                st.subheader(t("ranking_title"))
                st.caption(t("ranking_caption"))
            with count_col:
                st.caption(f"{min(10, len(view_df))} {t('motif_count')}")

            ranked = view_df.nsmallest(10, "RANK").copy()
            ranking_view = pd.DataFrame(
                {
                    t("rank"): [f"#{int(rank)}" for rank in ranked["RANK"]],
                    t("motif"): ranked.apply(
                        lambda row: (
                            f"{short_motif_name(row['Nama Motif'], 30)} · "
                            f"{row['Kode Motif']} · {format_idr(PRICE)} · "
                            f"{local_recommendation(int(row['RANK']), row['Keterangan'])}"
                        ),
                        axis=1,
                    ),
                    t("technique"): ranked["Nama Motif"].map(classify_technique),
                    t("units"): ranked["Unit Terjual"].map(
                        lambda value: format_number(float(value)) if pd.notna(value) else "—"
                    ),
                    t("revenue"): ranked["Nilai Standar (Rp)"].map(
                        lambda value: compact_idr(float(value)) if pd.notna(value) else "—"
                    ),
                    t("score"): ranked["Skor Akhir (Vi)"].map(
                        lambda value: f"{float(value):.2f}"
                    ),
                }
            )
            st.dataframe(
                ranking_view,
                use_container_width=True,
                hide_index=True,
                height=360,
                column_config={
                    t("rank"): st.column_config.TextColumn(t("rank"), width="small"),
                    t("motif"): st.column_config.TextColumn(t("motif"), width=400),
                    t("technique"): st.column_config.TextColumn(t("technique"), width=150),
                    t("units"): st.column_config.TextColumn(t("units"), width=75),
                    t("revenue"): st.column_config.TextColumn(t("revenue"), width=105),
                    t("score"): st.column_config.TextColumn(t("score"), width=80),
                },
            )

        with st.container(border=True):
            st.subheader(t("score_chart"))
            st.caption(t("score_chart_caption"))
            weight_summary = " · ".join(
                f"{criterion} {WEIGHTS[criterion]:.0%}" for criterion in CRITERIA
            )
            st.caption(f"{t('criterion_weights')}: {weight_summary}")
            chart_data = view_df.nsmallest(6, "RANK").sort_values("RANK")
            chart_names = chart_data["Nama Motif"].map(short_motif_name)
            chart_scores = chart_data["Skor Akhir (Vi)"] * 100
            chart_units = chart_data["Unit Terjual"].fillna(0)
            fig = go.Figure(
                go.Bar(
                    x=chart_scores,
                    y=chart_names,
                    orientation="h",
                    marker={
                        "color": [
                            colors["accent"] if rank == 1 else colors["navy"]
                            for rank in chart_data["RANK"]
                        ],
                        "line": {"width": 0},
                    },
                    text=chart_scores.map(lambda value: f"{value:.0f}"),
                    textposition="inside",
                    customdata=[
                        [
                            int(row["RANK"]),
                            format_number(float(row["Unit Terjual"])),
                            f"{float(row['Skor Akhir (Vi)']):.3f}",
                            compact_idr(float(row["Unit Terjual"]) * PRICE),
                        ]
                        for _, row in chart_data.iterrows()
                    ],
                    hovertemplate=(
                        "%{y}<br>"
                        + t("rank")
                        + " #%{customdata[0]}<br>"
                        + t("score")
                        + ": %{customdata[2]}<br>"
                        + t("units")
                        + ": %{customdata[1]}<br>"
                        + t("revenue")
                        + ": %{customdata[3]}<extra></extra>"
                    ),
                )
            )
            fig.update_layout(
                template=colors["plot"],
                paper_bgcolor=colors["card"],
                plot_bgcolor=colors["card"],
                font={"color": colors["text"], "family": "Inter, sans-serif", "size": 10},
                margin={"l": 2, "r": 28, "t": 0, "b": 0},
                height=178,
                showlegend=False,
                xaxis={
                    "range": [0, 105],
                    "domain": [0, 0.80],
                    "showgrid": False,
                    "showticklabels": False,
                    "zeroline": False,
                },
                yaxis={"title": None, "autorange": "reversed", "tickfont": {"size": 8}},
                annotations=[
                    {
                        "x": 0.84,
                        "y": name,
                        "xref": "paper",
                        "yref": "y",
                        "text": f"{format_number(float(units))} pcs",
                        "showarrow": False,
                        "xanchor": "left",
                        "font": {"size": 8, "color": colors["text"]},
                    }
                    for name, units in zip(chart_names, chart_units)
                ],
            )
            st.plotly_chart(fig, use_container_width=True, config={"displayModeBar": False})

    with right:
        with st.container(border=True):
            st.subheader(t("donut_title"))
            st.caption(t("donut_caption"))
            donut_source = view_df.sort_values("RANK").copy()
            donut_top = donut_source.head(6)
            remainder_units = float(donut_source.iloc[6:]["Unit Terjual"].fillna(0).sum())
            pie_labels = donut_top["Nama Motif"].map(short_motif_name).tolist()
            pie_values = donut_top["Unit Terjual"].fillna(0).astype(float).tolist()
            if remainder_units > 0:
                pie_labels.append(t("other_motifs"))
                pie_values.append(remainder_units)
            pie_total = sum(pie_values)
            pie_labels = [
                f"{label} · {value / pie_total:.1%}" if pie_total else label
                for label, value in zip(pie_labels, pie_values)
            ]
            pie_colors = [
                colors["accent"],
                colors["navy"],
                colors["green"],
                "#667085",
                "#B7B6C2",
                "#D5D1C8",
                "#AAB4C5",
            ]
            donut = go.Figure(
                go.Pie(
                    labels=pie_labels,
                    values=pie_values,
                    hole=0.62,
                    sort=False,
                    direction="clockwise",
                    marker={"colors": pie_colors, "line": {"color": colors["card"], "width": 2}},
                    textinfo="none",
                    hovertemplate="%{label}<br>%{value:,.0f} pcs · %{percent}<extra></extra>",
                )
            )
            donut.update_layout(
                template=colors["plot"],
                paper_bgcolor=colors["card"],
                plot_bgcolor=colors["card"],
                font={"color": colors["text"], "family": "Inter, sans-serif", "size": 10},
                margin={"l": 3, "r": 3, "t": 2, "b": 2},
                height=220,
                showlegend=True,
                legend={
                    "orientation": "v",
                    "x": 1.02,
                    "y": 0.5,
                    "font": {"size": 8},
                    "itemsizing": "constant",
                },
                annotations=[
                    {
                        "text": (
                            f"<b>{format_number(view_units)}</b><br>"
                            f"<span style='font-size:9px'>{t('total_units')}</span>"
                        ),
                        "xref": "paper",
                        "x": 0.5,
                        "y": 0.5,
                        "yref": "paper",
                        "xanchor": "center",
                        "yanchor": "middle",
                        "align": "center",
                        "showarrow": False,
                        "font": {"size": 12, "color": colors["text"]},
                    }
                ],
            )
            st.plotly_chart(donut, use_container_width=True)

        with st.container(border=True):
            st.subheader(t("insights_title"))
            driver_text = t(
                "top_insight",
                name=top_motif["Nama Motif"],
                score=top_motif["Skor Akhir (Vi)"],
                units=format_number(top_motif_units),
            ).replace("**", "")
            recommendation_text = t("top10_insight", count=top10_count)
            priority_text = t(
                "priority_text", name=top_motif["Nama Motif"]
            ).replace("**", "")
            st.markdown(
                f"""
                <div class="insight-box">
                    <div class="insight-heading">
                        <span class="insight-icon">✓</span>{escape(t('key_driver'))}
                    </div>
                    <div class="insight-copy">{escape(driver_text)}</div>
                    <div class="insight-note">{escape(recommendation_text)}</div>
                </div>
                <div class="insight-box insight-priority">
                    <div class="insight-heading">
                        <span class="insight-icon">↗</span>{escape(t('priority_title'))}
                    </div>
                    <div class="insight-copy">{escape(priority_text)}</div>
                </div>
                """,
                unsafe_allow_html=True,
            )
            st.caption(t("price_note", price=format_idr(PRICE)))
            st.caption(t("stock_note"))
elif selected_page == "recommendations":
    runpy.run_path(str(Path(__file__).with_name("ke2.py")))
elif selected_page == "buyers":
    runpy.run_path(str(Path(__file__).with_name("ke3.py")))
elif selected_page == "production":
    runpy.run_path(str(Path(__file__).with_name("ke4.py")))
elif selected_page == "reports":
    runpy.run_path(str(Path(__file__).with_name("ke5.py")))
else:
    st.title(f"e-Batik — {t(selected_page)}")
    st.caption(t("dashboard_subtitle"))
    with st.container(border=True):
        st.markdown(f"### {t('coming_soon')}")
        st.write(t("placeholder_desc"))
        st.markdown(f"**{t('next_step')}**")
        st.write(TEXT[language]["planned"][selected_page])
