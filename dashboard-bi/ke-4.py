from __future__ import annotations

import re
from html import escape
from pathlib import Path

import pandas as pd
import plotly.graph_objects as go
import streamlit as st


embedded = st.session_state.get("_ebatik_page_embedded", False)
if not embedded:
    st.set_page_config(
        page_title="e-Batik | Cost & Production Performance",
        page_icon="🧵",
        layout="wide",
        initial_sidebar_state="expanded",
    )

PRICE = 60_000
CRITERIA = ["C1", "C2", "C3", "C4", "C5"]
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
        "title": "e-Batik — Cost & Production Performance",
        "subtitle": "Cost simulation, SAW motif demand and workshop target planning",
        "snapshot": "SAW workbook snapshot",
        "export": "Export CSV",
        "cost_inputs": "Cost Assumptions · Simulation",
        "cost_note": "Enter estimated per-piece costs. These are user inputs, not costs recorded in the workbook.",
        "fabric": "Fabric",
        "labor": "Artisan labor",
        "dye": "Dyes, wax & cap",
        "packaging": "Packaging & QC",
        "unit_cost": "Simulated Unit Cost",
        "gross_margin": "Simulated Gross Margin",
        "top_motifs": "SAW Motifs",
        "recorded_units": "Recorded Units Sold",
        "per_piece": "per piece",
        "simulation": "Simulation",
        "table_title": "Unit Cost & Margin by Motif",
        "table_note": "Motif scores and recorded units come from the SAW workbook; costs and margins use the assumptions above.",
        "rank": "Rank",
        "code": "Code",
        "motif": "Motif",
        "units": "Recorded Units",
        "standard_value": "Est. Standard Value",
        "cost_each": "Sim. Cost / Piece",
        "total_cost": "Sim. Total Cost",
        "margin": "Sim. Margin",
        "cost_structure": "Simulated Cost Structure",
        "cost_structure_note": "Share of the entered per-piece cost assumptions",
        "cost_total": "Sim. Unit Cost",
        "output_title": "Workshop Output vs Target · Simulation",
        "output_note": "The workbook has no production records. Enter completed output and a target to test a scenario.",
        "completed": "Completed pieces",
        "target": "Target pieces",
        "set_target": "Set a target above zero to display simulated progress.",
        "output_progress": "Simulated target progress",
        "insights": "Production Efficiency Insights",
        "insights_note": "Insights use SAW demand and your editable cost/output assumptions.",
        "unit_margin": "Estimated margin per piece",
        "workbook_demand": "Workbook unit demand",
        "price_note": "Standard selling price is fixed at Rp60,000 per piece.",
        "no_cost": "Estimated costs meet or exceed the standard price. Review the inputs before using this scenario.",
        "positive_margin": "At the entered costs, estimated gross margin is {margin:.1%} ({amount} per piece).",
        "top_motif": "Highest SAW priority: {name} (rank #{rank}, Vi {score:.3f}).",
        "no_workbook": "SAW workbook not found or readable. Open this page from awal.py to use the dashboard's built-in fallback data.",
        "data_limit": "Actual workshop costs, production output, artisan capacity and transaction dates are not included in the SAW workbook.",
        "coming_soon": "This page is prepared for the next implementation stage.",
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
        "title": "e-Batik — Biaya & Kinerja Produksi",
        "subtitle": "Simulasi biaya, permintaan motif SAW, dan target workshop",
        "snapshot": "Snapshot workbook SAW",
        "export": "Ekspor CSV",
        "cost_inputs": "Asumsi Biaya · Simulasi",
        "cost_note": "Masukkan estimasi biaya per pcs. Nilai ini adalah input pengguna, bukan biaya dari workbook.",
        "fabric": "Kain",
        "labor": "Tenaga pengrajin",
        "dye": "Pewarna, malam & cap",
        "packaging": "Kemasan & QC",
        "unit_cost": "Biaya Satuan Simulasi",
        "gross_margin": "Margin Kotor Simulasi",
        "top_motifs": "Motif SAW",
        "recorded_units": "Unit Terjual Tercatat",
        "per_piece": "per pcs",
        "simulation": "Simulasi",
        "table_title": "Biaya Satuan & Margin per Motif",
        "table_note": "Skor dan unit tercatat berasal dari workbook SAW; biaya dan margin memakai asumsi di atas.",
        "rank": "Rank",
        "code": "Kode",
        "motif": "Motif",
        "units": "Unit Tercatat",
        "standard_value": "Estimasi Nilai Standar",
        "cost_each": "Biaya Sim. / Pcs",
        "total_cost": "Total Biaya Sim.",
        "margin": "Margin Sim.",
        "cost_structure": "Struktur Biaya Simulasi",
        "cost_structure_note": "Porsi dari asumsi biaya per pcs yang Anda masukkan",
        "cost_total": "Biaya Sim. / Pcs",
        "output_title": "Output Workshop vs Target · Simulasi",
        "output_note": "Workbook tidak memuat catatan produksi. Masukkan output selesai dan target untuk menguji skenario.",
        "completed": "Output selesai (pcs)",
        "target": "Target produksi (pcs)",
        "set_target": "Isi target lebih dari nol untuk melihat progres simulasi.",
        "output_progress": "Progres target simulasi",
        "insights": "Wawasan Efisiensi Produksi",
        "insights_note": "Wawasan memakai permintaan SAW dan asumsi biaya/output yang dapat diubah.",
        "unit_margin": "Estimasi margin per pcs",
        "workbook_demand": "Permintaan unit di workbook",
        "price_note": "Harga jual standar ditetapkan Rp60.000 per pcs.",
        "no_cost": "Estimasi biaya sama dengan atau melebihi harga standar. Periksa input sebelum memakai skenario ini.",
        "positive_margin": "Dengan biaya yang dimasukkan, estimasi margin kotor {margin:.1%} ({amount} per pcs).",
        "top_motif": "Prioritas SAW tertinggi: {name} (rank #{rank}, Vi {score:.3f}).",
        "no_workbook": "Workbook SAW tidak ditemukan atau tidak terbaca. Buka halaman ini dari awal.py untuk memakai fallback bawaan dashboard.",
        "data_limit": "Biaya workshop aktual, output produksi, kapasitas pengrajin, dan tanggal transaksi tidak tersedia di workbook SAW.",
        "coming_soon": "Halaman ini disiapkan untuk tahap berikutnya.",
    },
}

language = st.session_state.get("language", "EN") if embedded else st.session_state.get(
    "language_ke3", "EN"
)


def t(key: str) -> str:
    return TEXT[language][key]


def normalize_header(value: object) -> str:
    if pd.isna(value):
        return ""
    return re.sub(r"\s+", " ", str(value).strip().lower())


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


def find_header(raw: pd.DataFrame, tokens: tuple[str, ...]) -> tuple[int, dict[str, int]]:
    for row_index, row in raw.iterrows():
        headers = {normalize_header(value): column for column, value in row.items()}
        if all(token in " | ".join(headers) for token in tokens):
            return int(row_index), headers
    raise ValueError(f"Could not find SAW header containing {tokens}.")


def read_saw_workbook(path: Path) -> pd.DataFrame:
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
        item: dict[str, object] = {
            "Kode Motif": str(code).strip(),
            "Nama Motif": str(row.iloc[name_column]).strip(),
            "Unit Terjual": (
                pd.to_numeric(row.iloc[units_column], errors="coerce")
                if units_column is not None
                else 0
            ),
        }
        for criterion, column in criteria_columns.items():
            assert column is not None
            item[criterion] = pd.to_numeric(row.iloc[column], errors="coerce")
        alternatives.append(item)

    rank_code = matching_column(rank_headers, "kode motif")
    score_column = matching_column(rank_headers, "skor akhir")
    rank_column = matching_column(rank_headers, "rank")
    if rank_code is None or score_column is None or rank_column is None:
        raise ValueError("The SAW ranking table is incomplete.")
    rankings: list[dict[str, object]] = []
    for _, row in raw.iloc[rank_row + 1 :].iterrows():
        code = row.iloc[rank_code]
        if pd.isna(code) or not str(code).strip().upper().startswith("MTF-"):
            if rankings:
                break
            continue
        rankings.append(
            {
                "Kode Motif": str(code).strip(),
                "Skor Akhir (Vi)": pd.to_numeric(row.iloc[score_column], errors="coerce"),
                "RANK": pd.to_numeric(row.iloc[rank_column], errors="coerce"),
            }
        )
    data = pd.DataFrame(alternatives).merge(
        pd.DataFrame(rankings),
        on="Kode Motif",
        how="left",
        validate="one_to_one",
    )
    if data.empty or data["RANK"].isna().any():
        raise ValueError("SAW alternatives are missing rank or score data.")
    data["RANK"] = data["RANK"].astype(int)
    data["Unit Terjual"] = pd.to_numeric(data["Unit Terjual"], errors="coerce").fillna(0)
    data["Harga Standar (Rp)"] = PRICE
    return data.sort_values(["RANK", "Kode Motif"]).reset_index(drop=True)


def load_data() -> tuple[pd.DataFrame, str]:
    if embedded:
        return (
            st.session_state["_ebatik_saw_data"].copy(),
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
            return read_saw_workbook(path), path.name
    raise FileNotFoundError(t("no_workbook"))


def money(value: float) -> str:
    return f"Rp {value:,.0f}".replace(",", ".")


def number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def card(label: str, value: str, detail: str, badge: str = "") -> None:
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


def render_standalone_sidebar() -> tuple[str, str, str]:
    with st.sidebar:
        st.markdown(
            '<div class="brand"><div class="brand-icon">✿</div>'
            '<div><b>e-Batik</b><small>UMKM Batik BI</small></div></div>',
            unsafe_allow_html=True,
        )
        st.divider()
        with st.container(border=True):
            st.caption(t("preferences"))
            selected_language = st.radio(
                t("language"),
                ["ID", "EN"],
                index=1,
                horizontal=True,
                key="language_ke3",
            )
            selected_theme = st.radio(
                t("theme"),
                ["Warm Cream", "Slate Dark"],
                horizontal=True,
                key="theme_ke3",
            )
        pages = ["overview", "recommendations", "buyers", "production", "reports"]
        icons = {
            "overview": "▦",
            "recommendations": "✦",
            "buyers": "◉",
            "production": "⚒",
            "reports": "▤",
        }
        st.caption(t("navigation"))
        if "page_navigation_ke4" not in st.session_state:
            st.session_state["page_navigation_ke4"] = "production"
        for page in pages:
            st.button(
                f"{icons[page]}  {t(page)}",
                key=f"nav_ke4_{page}",
                type=(
                    "primary"
                    if st.session_state["page_navigation_ke4"] == page
                    else "secondary"
                ),
                use_container_width=True,
                on_click=lambda value=page: st.session_state.__setitem__(
                    "page_navigation_ke4", value
                ),
            )
        st.markdown(
            '<div class="profile"><div class="avatar">AA</div>'
            '<div><b>Arini Alufazzayan</b><small>BI &amp; Data Lead</small></div></div>',
            unsafe_allow_html=True,
        )
    return selected_language, selected_theme, st.session_state["page_navigation_ke4"]


if embedded:
    theme = st.session_state.get("theme", "Warm Cream")
    page = "production"
else:
    language, theme, page = render_standalone_sidebar()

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
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] {{ gap:4px; flex-wrap:wrap; }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label {{
      max-width:100%; padding:5px 7px; border-radius:8px; color:#d7dfeb;
      white-space:normal !important; font-size:9px;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label:has(input:checked) {{
      background:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [data-testid="stRadio"] [data-baseweb="radio"],
    [data-testid="stSidebar"] [data-testid="stRadio"] [role="radiogroup"] label > div:first-child {{
      display:none !important;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke4_"] button {{
      justify-content:flex-start; text-align:left; white-space:normal; overflow-wrap:anywhere;
      min-height:2.05rem; padding:.35rem .5rem; border-radius:8px; font-size:9px; line-height:1.25;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke4_"] button[kind="primary"] {{
      background:#26334a; border-color:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke4_"] button[kind="secondary"] {{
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
    [data-testid="stDataFrame"], [data-testid="stPlotlyChart"] {{
      border:1px solid var(--border); border-radius:10px; background:var(--card); padding:3px;
    }}
    .metric-card {{ min-height:78px; padding:9px 10px; border:1px solid var(--border);
      border-radius:11px; background:var(--card); box-shadow:0 2px 7px rgba(23,35,59,.04); }}
    .metric-head {{ display:flex; align-items:center; justify-content:space-between; gap:5px;
      color:var(--muted); font-size:9px; line-height:1.2; }}
    .metric-value {{ color:var(--text); font-size:17px; font-weight:750; line-height:1.2; margin-top:7px; }}
    .metric-detail {{ color:var(--muted); font-size:8px; margin-top:4px; }}
    .badge {{ background:#e4f6ed; color:#087b57; padding:2px 6px; border-radius:10px;
      font-size:8px; font-weight:700; white-space:nowrap; }}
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
    data, source = load_data()
except (FileNotFoundError, ValueError, KeyError, IndexError, OSError, ImportError) as error:
    st.error(str(error) if str(error) else t("no_workbook"))
    st.stop()

if page != "production":
    st.title(f"e-Batik — {t(page)}")
    st.caption(t("subtitle"))
    st.info(t("coming_soon"))
else:
    total_units = float(data["Unit Terjual"].fillna(0).sum())
    top10_count = int((data["RANK"] <= 10).sum())
    top_motif = data.loc[data["RANK"].idxmin()]

    st.caption(f"{t('snapshot')}: {source}")
    st.title(t("title"))
    st.caption(t("subtitle"))
    with st.expander(t("cost_inputs"), expanded=True):
        st.caption(t("cost_note"))
        input_cols = st.columns(4, gap="small")
        defaults = [24_000, 12_000, 6_000, 4_000]
        labels = [t("fabric"), t("labor"), t("dye"), t("packaging")]
        keys = ["cost_fabric", "cost_labor", "cost_dye", "cost_packaging"]
        entered: dict[str, float] = {}
        for column, label, default, key in zip(input_cols, labels, defaults, keys):
            with column:
                entered[key] = float(
                    st.number_input(
                        label,
                        min_value=0,
                        max_value=PRICE * 5,
                        step=1_000,
                        value=default,
                        key=f"ke4_{key}",
                    )
                )

    unit_cost = sum(entered.values())
    unit_margin = PRICE - unit_cost
    margin_rate = unit_margin / PRICE if PRICE else 0
    recorded_value = total_units * PRICE
    simulated_total_cost = total_units * unit_cost
    simulated_total_margin = total_units * unit_margin

    header_left, header_right = st.columns([1.7, 0.8], vertical_alignment="center")
    with header_left:
        st.caption(t("data_limit"))
    with header_right:
        export_data = data[
            ["RANK", "Kode Motif", "Nama Motif", "Unit Terjual"]
        ].copy()
        export_data["Harga Standar (Rp)"] = PRICE
        export_data["Biaya Simulasi per Pcs (Rp)"] = unit_cost
        export_data["Total Biaya Simulasi (Rp)"] = export_data["Unit Terjual"] * unit_cost
        export_data["Margin Simulasi (Rp)"] = (
            export_data["Unit Terjual"] * unit_margin
        )
        export_data["Nilai Standar Estimasi (Rp)"] = (
            export_data["Unit Terjual"] * PRICE
        )
        st.download_button(
            t("export"),
            data=export_data.to_csv(index=False).encode("utf-8-sig"),
            file_name="e-batik-cost-production-simulation.csv",
            mime="text/csv",
            type="primary",
            use_container_width=True,
        )

    metrics = st.columns(4, gap="small")
    with metrics[0]:
        card(t("unit_cost"), money(unit_cost), t("per_piece"), t("simulation"))
    with metrics[1]:
        card(
            t("gross_margin"),
            f"{margin_rate:.1%}",
            f"{money(unit_margin)} {t('per_piece')}",
            t("simulation"),
        )
    with metrics[2]:
        card(t("top_motifs"), str(len(data)), f"{top10_count} Top 10 SAW")
    with metrics[3]:
        card(
            t("recorded_units"),
            f"{number(total_units)} pcs",
            f"{money(recorded_value)} · {t('standard_value')}",
        )

    left, right = st.columns([1.62, 1], gap="small")
    with left:
        with st.container(border=True):
            st.subheader(t("table_title"))
            st.caption(t("table_note"))
            top_variants = data.nsmallest(6, "RANK").copy()
            table = pd.DataFrame(
                {
                    t("rank"): [f"#{int(rank)}" for rank in top_variants["RANK"]],
                    t("motif"): top_variants["Nama Motif"],
                    t("units"): top_variants["Unit Terjual"].map(
                        lambda value: number(float(value))
                    ),
                    t("standard_value"): top_variants["Unit Terjual"].map(
                        lambda value: money(float(value) * PRICE)
                    ),
                    t("cost_each"): money(unit_cost),
                    t("total_cost"): top_variants["Unit Terjual"].map(
                        lambda value: money(float(value) * unit_cost)
                    ),
                    t("margin"): f"{margin_rate:.1%}",
                }
            )
            st.dataframe(
                table,
                use_container_width=True,
                hide_index=True,
                height=300,
            )

        with st.container(border=True):
            st.subheader(t("output_title"))
            st.caption(t("output_note"))
            output_col, target_col = st.columns(2)
            with output_col:
                completed = st.number_input(
                    t("completed"),
                    min_value=0,
                    max_value=1_000_000,
                    value=0,
                    step=10,
                    key="ke4_completed",
                )
            with target_col:
                target = st.number_input(
                    t("target"),
                    min_value=0,
                    max_value=1_000_000,
                    value=0,
                    step=10,
                    key="ke4_target",
                )
            if target:
                progress = min(completed / target, 1.0)
                st.progress(progress, text=f"{t('output_progress')}: {progress:.0%}")
                st.caption(f"{number(float(completed))} / {number(float(target))} pcs")
            else:
                st.info(t("set_target"))

    with right:
        with st.container(border=True):
            st.subheader(t("cost_structure"))
            st.caption(t("cost_structure_note"))
            cost_labels = [t("fabric"), t("labor"), t("dye"), t("packaging")]
            cost_values = list(entered.values())
            pie = go.Figure(
                go.Pie(
                    labels=cost_labels,
                    values=cost_values,
                    hole=0.62,
                    sort=False,
                    marker={
                        "colors": [
                            colors["navy"],
                            colors["accent"],
                            colors["green"],
                            "#B7B6C2",
                        ],
                        "line": {"color": colors["card"], "width": 2},
                    },
                    textinfo="none",
                    hovertemplate="%{label}<br>%{value:,.0f} · %{percent}<extra></extra>",
                )
            )
            pie.update_layout(
                template=colors["plot"],
                paper_bgcolor=colors["card"],
                plot_bgcolor=colors["card"],
                font={"color": colors["text"], "family": "Inter, sans-serif", "size": 9},
                margin={"l": 4, "r": 4, "t": 2, "b": 2},
                height=245,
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
                            f"<b>{money(unit_cost)}</b><br>"
                            f"<span style='font-size:8px'>{t('cost_total')}</span>"
                        ),
                        "x": 0.5,
                        "y": 0.5,
                        "xref": "paper",
                        "yref": "paper",
                        "xanchor": "center",
                        "yanchor": "middle",
                        "align": "center",
                        "showarrow": False,
                        "font": {"size": 10, "color": colors["text"]},
                    }
                ],
            )
            st.plotly_chart(pie, use_container_width=True, config={"displayModeBar": False})

        with st.container(border=True):
            st.subheader(t("insights"))
            st.caption(t("insights_note"))
            if unit_margin >= 0:
                st.success(
                    t("positive_margin").format(
                        margin=margin_rate,
                        amount=money(unit_margin),
                    )
                )
            else:
                st.warning(t("no_cost"))
            st.write(
                t("top_motif").format(
                    name=top_motif["Nama Motif"],
                    rank=int(top_motif["RANK"]),
                    score=float(top_motif["Skor Akhir (Vi)"]),
                )
            )
            st.caption(
                f"{t('workbook_demand')}: {number(total_units)} pcs · "
                f"{t('standard_value')}: {money(recorded_value)}"
            )
            st.caption(f"{t('unit_margin')}: {money(unit_margin)}")
            st.caption(
                f"{t('simulation')}: {money(simulated_total_cost)} {t('total_cost')} · "
                f"{money(simulated_total_margin)} {t('margin')}"
            )