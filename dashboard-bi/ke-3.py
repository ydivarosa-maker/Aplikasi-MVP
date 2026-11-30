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
        page_title="e-Batik | Transaction & Buyer Insights",
        page_icon="🧵",
        layout="wide",
        initial_sidebar_state="expanded",
    )

PRICE = 60_000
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
        "title": "e-Batik — Transaction & Buyer Insights",
        "subtitle": "Recorded motif demand, SAW ranking and buyer-data availability",
        "source": "Data source",
        "period": "Data scope",
        "all": "All Motifs",
        "top10": "Top 10 SAW",
        "units": "Recorded Units Sold",
        "buyers": "Buyer Records",
        "dates": "Dated Transactions",
        "motifs": "SAW Motifs",
        "not_in_data": "Not in workbook",
        "snapshot": "SAW workbook snapshot",
        "summary": "Motif Sales Summary",
        "summary_note": "Workbook unit totals by motif; these are not individual orders.",
        "rank": "Rank",
        "code": "Motif Code",
        "motif": "Motif",
        "sold": "Units Sold",
        "standard_price": "Standard Price",
        "est_value": "Est. Standard Value",
        "score": "SAW Score",
        "buyer_segments": "Buyer Segment Breakdown",
        "buyer_note": "Buyer names and segment records are not included in the SAW workbook.",
        "pattern": "Purchasing Pattern Insights",
        "pattern_note": "Insights are limited to the recorded motif totals and SAW results.",
        "top_motif": "Highest SAW priority: {name} · rank #{rank} · Vi {score:.3f}.",
        "top_demand": "Highest recorded motif total: {name} · {units} pcs.",
        "value_note": "Estimated standard value uses units sold × Rp60,000; it is not dated transaction revenue.",
        "chart": "Recorded Unit Demand by Leading Motifs",
        "chart_note": "Motif totals from the workbook; no weekly or daily timestamps are available.",
        "fallback": "SAW workbook could not be found or read. Open this page from awal.py to use the dashboard fallback.",
        "empty": "No motifs found for this scope.",
        "not_available": "Not available",
        "coming_soon": "This page is prepared for the next implementation stage.",
        "segments_missing": "Buyer segment data is unavailable",
        "data_limit": "The workbook contains no transaction IDs, customer names, buyer segments, payment methods, or transaction dates.",
        "export": "Export CSV",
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
        "title": "e-Batik — Wawasan Transaksi & Pembeli",
        "subtitle": "Permintaan motif tercatat, peringkat SAW, dan ketersediaan data pembeli",
        "source": "Sumber data",
        "period": "Cakupan data",
        "all": "Semua Motif",
        "top10": "Top 10 SAW",
        "units": "Unit Terjual Tercatat",
        "buyers": "Data Pembeli",
        "dates": "Transaksi Bertanggal",
        "motifs": "Motif SAW",
        "not_in_data": "Tidak ada di workbook",
        "snapshot": "Snapshot workbook SAW",
        "summary": "Ringkasan Penjualan Motif",
        "summary_note": "Total unit per motif dari workbook; ini bukan rincian pesanan satu per satu.",
        "rank": "Rank",
        "code": "Kode Motif",
        "motif": "Motif",
        "sold": "Unit Terjual",
        "standard_price": "Harga Standar",
        "est_value": "Estimasi Nilai Standar",
        "score": "Skor SAW",
        "buyer_segments": "Rincian Segmen Pembeli",
        "buyer_note": "Nama pembeli dan catatan segmen tidak tersedia di workbook SAW.",
        "pattern": "Wawasan Pola Pembelian",
        "pattern_note": "Wawasan dibatasi pada total motif tercatat dan hasil SAW.",
        "top_motif": "Prioritas SAW tertinggi: {name} · rank #{rank} · Vi {score:.3f}.",
        "top_demand": "Total tercatat tertinggi: {name} · {units} pcs.",
        "value_note": "Estimasi nilai standar dihitung dari unit × Rp60.000; bukan pendapatan transaksi bertanggal.",
        "chart": "Unit Terjual Tercatat per Motif Teratas",
        "chart_note": "Total motif dari workbook; tidak tersedia tanggal harian atau mingguan.",
        "fallback": "Workbook SAW tidak ditemukan atau tidak terbaca. Buka halaman ini dari awal.py untuk memakai fallback dashboard.",
        "empty": "Tidak ada motif pada cakupan ini.",
        "not_available": "Tidak tersedia",
        "coming_soon": "Halaman ini disiapkan untuk tahap berikutnya.",
        "segments_missing": "Data segmen pembeli tidak tersedia",
        "data_limit": "Workbook tidak memuat ID transaksi, nama pelanggan, segmen pembeli, metode pembayaran, atau tanggal transaksi.",
        "export": "Ekspor CSV",
    },
}

language = (
    st.session_state.get("language", "EN")
    if embedded
    else st.session_state.get("language_ke3", "EN")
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
    if code_column is None or name_column is None:
        raise ValueError("The SAW sheet is missing motif identifiers or names.")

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
    raise FileNotFoundError(t("fallback"))


def number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def money(value: float) -> str:
    return f"Rp {value:,.0f}".replace(",", ".")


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
            selected_language = st.radio(
                t("language"), ["ID", "EN"], index=1, horizontal=True, key="language_ke3"
            )
            selected_theme = st.radio(
                t("theme"), ["Warm Cream", "Slate Dark"], horizontal=True, key="theme_ke3"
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
        if "page_navigation_ke3" not in st.session_state:
            st.session_state["page_navigation_ke3"] = "buyers"
        for page in pages:
            st.button(
                f"{icons[page]}  {t(page)}",
                key=f"nav_ke3_{page}",
                type=(
                    "primary"
                    if st.session_state["page_navigation_ke3"] == page
                    else "secondary"
                ),
                use_container_width=True,
                on_click=lambda value=page: st.session_state.__setitem__(
                    "page_navigation_ke3", value
                ),
            )
        st.markdown(
            '<div class="profile"><div class="avatar">AA</div>'
            '<div><b>Arini Alufazzayan</b><small>BI &amp; Data Lead</small></div></div>',
            unsafe_allow_html=True,
        )
    return selected_language, selected_theme, st.session_state["page_navigation_ke3"]


if embedded:
    theme = st.session_state.get("theme", "Warm Cream")
    page = "buyers"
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
    [data-testid="stSidebar"] [class*="st-key-nav_ke3_"] button {{
      justify-content:flex-start; text-align:left; white-space:normal; overflow-wrap:anywhere;
      min-height:2.05rem; padding:.35rem .5rem; border-radius:8px; font-size:9px; line-height:1.25;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke3_"] button[kind="primary"] {{
      background:#26334a; border-color:#26334a; color:#fff;
    }}
    [data-testid="stSidebar"] [class*="st-key-nav_ke3_"] button[kind="secondary"] {{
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
    [data-testid="stPlotlyChart"], [data-testid="stDataFrame"] {{
      border:1px solid var(--border); border-radius:10px; background:var(--card); padding:3px;
    }}
    [data-testid="stDownloadButton"] button, [data-testid="stButton"] button {{
      min-height:2.05rem; border-radius:8px; font-size:.8rem;
    }}
    [data-testid="stDownloadButton"] button[kind="primary"] {{ background:#111a36; color:#fff; border:0; }}
    .metric-card {{ min-height:80px; padding:10px 11px; border:1px solid var(--border);
      border-radius:11px; background:var(--card); box-shadow:0 2px 7px rgba(23,35,59,.04); }}
    .metric-head {{ display:flex; align-items:center; justify-content:space-between; gap:5px;
      color:var(--muted); font-size:9px; line-height:1.2; }}
    .metric-value {{ color:var(--text); font-size:17px; font-weight:750; line-height:1.2; margin-top:8px; }}
    .metric-detail {{ color:var(--muted); font-size:8px; margin-top:4px; }}
    .badge {{ background:#e4f6ed; color:#087b57; padding:2px 6px; border-radius:10px;
      font-size:8px; font-weight:700; white-space:nowrap; }}
    .note-card {{ margin:7px 0; padding:10px; border:1px solid var(--border);
      border-radius:9px; background:var(--bg); color:var(--text); font-size:9px; line-height:1.4; }}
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
    st.error(str(error) if str(error) else t("fallback"))
    st.stop()

if page != "buyers":
    st.title(f"e-Batik — {t(page)}")
    st.info(t("coming_soon"))
else:
    data = data.copy()
    data["Unit Terjual"] = pd.to_numeric(data["Unit Terjual"], errors="coerce").fillna(0)
    data["Harga Standar (Rp)"] = PRICE
    data["Nilai Standar (Rp)"] = data["Unit Terjual"] * PRICE
    top10_count = int((data["RANK"] <= 10).sum())
    total_units = float(data["Unit Terjual"].sum())
    top_motif = data.loc[data["RANK"].idxmin()]
    top_demand = data.loc[data["Unit Terjual"].idxmax()]

    st.caption(f"{t('source')}: {source} · {t('snapshot')}")
    title_col, export_col = st.columns([1.8, 0.6], vertical_alignment="center")
    with title_col:
        st.title(t("title"))
        st.caption(t("subtitle"))
    with export_col:
        export_scope = st.session_state.get("ke3_scope", "all")
        export_rows = (
            data.nsmallest(10, "RANK").copy()
            if export_scope == "top10"
            else data.copy()
        )
        export_rows["Harga Standar (Rp)"] = PRICE
        export_rows["Nilai Standar (Rp)"] = export_rows["Unit Terjual"] * PRICE
        st.download_button(
            t("export"),
            data=export_rows.to_csv(index=False).encode("utf-8-sig"),
            file_name="e-batik-motif-sales-summary.csv",
            mime="text/csv",
            type="primary",
            use_container_width=True,
        )

    filters = st.columns(2, gap="small")
    with filters[0]:
        st.button(
            t("all"),
            key="ke3_filter_all",
            type="primary" if export_scope == "all" else "secondary",
            use_container_width=True,
            on_click=lambda: st.session_state.__setitem__("ke3_scope", "all"),
        )
    with filters[1]:
        st.button(
            t("top10"),
            key="ke3_filter_top10",
            type="primary" if export_scope == "top10" else "secondary",
            use_container_width=True,
            on_click=lambda: st.session_state.__setitem__("ke3_scope", "top10"),
        )
    selected = (
        data.nsmallest(10, "RANK").copy()
        if export_scope == "top10"
        else data.copy()
    )

    metrics = st.columns(4, gap="small")
    with metrics[0]:
        card(t("units"), f"{number(total_units)} pcs", t("snapshot"), "Workbook total")
    with metrics[1]:
        card(t("buyers"), "—", t("not_in_data"))
    with metrics[2]:
        card(t("dates"), "—", t("not_available"))
    with metrics[3]:
        card(t("motifs"), str(len(data)), f"{top10_count} Top 10 SAW")

    left, right = st.columns([1.55, 1], gap="small")
    with left:
        with st.container(border=True):
            st.subheader(t("summary"))
            st.caption(t("summary_note"))
            if selected.empty:
                st.info(t("empty"))
            else:
                table = pd.DataFrame(
                    {
                        t("rank"): [f"#{int(rank)}" for rank in selected["RANK"]],
                        t("code"): selected["Kode Motif"],
                        t("motif"): selected["Nama Motif"],
                        t("sold"): selected["Unit Terjual"].map(
                            lambda value: number(float(value))
                        ),
                        t("standard_price"): money(PRICE),
                        t("est_value"): selected["Nilai Standar (Rp)"].map(
                            lambda value: money(float(value))
                        ),
                        t("score"): selected["Skor Akhir (Vi)"].map(
                            lambda value: f"{float(value):.3f}"
                        ),
                    }
                )
                st.dataframe(
                    table,
                    use_container_width=True,
                    hide_index=True,
                    height=350,
                )
            st.caption(t("value_note"))

        with st.container(border=True):
            st.subheader(t("chart"))
            st.caption(t("chart_note"))
            chart_data = data.nlargest(6, "Unit Terjual").sort_values("Unit Terjual")
            figure = go.Figure(
                go.Bar(
                    x=chart_data["Unit Terjual"],
                    y=chart_data["Nama Motif"],
                    orientation="h",
                    marker_color=colors["navy"],
                    customdata=chart_data[["Kode Motif", "RANK", "Skor Akhir (Vi)"]].to_numpy(),
                    hovertemplate=(
                        "%{y}<br>"
                        + t("sold")
                        + ": %{x}<br>"
                        + t("rank")
                        + ": #%{customdata[1]}<br>"
                        + t("score")
                        + ": %{customdata[2]:.3f}<extra></extra>"
                    ),
                )
            )
            figure.update_layout(
                template=colors["plot"],
                paper_bgcolor=colors["card"],
                plot_bgcolor=colors["card"],
                font={"color": colors["text"], "family": "Inter, sans-serif", "size": 9},
                margin={"l": 4, "r": 8, "t": 4, "b": 4},
                height=230,
                showlegend=False,
                xaxis={"title": t("sold"), "showgrid": False},
                yaxis={"title": None, "tickfont": {"size": 8}},
            )
            st.plotly_chart(
                figure,
                use_container_width=True,
                config={"displayModeBar": False},
            )

    with right:
        with st.container(border=True):
            st.subheader(t("buyer_segments"))
            st.caption(t("buyer_note"))
            st.markdown(
                f'<div class="note-card"><strong>{escape(t("segments_missing"))}</strong><br>'
                f'{escape(t("data_limit"))}</div>',
                unsafe_allow_html=True,
            )
            st.caption(f"{t('buyers')}: {t('not_in_data')}")
        with st.container(border=True):
            st.subheader(t("pattern"))
            st.caption(t("pattern_note"))
            st.markdown(
                f'<div class="note-card">{escape(t("top_motif").format(name=top_motif["Nama Motif"], rank=int(top_motif["RANK"]), score=float(top_motif["Skor Akhir (Vi)"])))}</div>'
                f'<div class="note-card">{escape(t("top_demand").format(name=top_demand["Nama Motif"], units=number(float(top_demand["Unit Terjual"]))))}</div>',
                unsafe_allow_html=True,
            )
            st.caption(t("value_note"))
            st.caption(t("data_limit"))
