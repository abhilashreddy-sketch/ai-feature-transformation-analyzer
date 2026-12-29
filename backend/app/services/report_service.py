"""Report export service (PDF via fpdf2, CSV, and JSON)."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List
import io
import pandas as pd
from fpdf import FPDF
from fpdf.enums import XPos, YPos


def _safe_text(text: str) -> str:
    """Keep text strictly Latin-1 safe for built-in PDF Helvetica font."""
    replacements = {
        "×": "x",
        "–": "-",
        "—": "-",
        "≈": "~=",
        "≥": ">=",
        "≤": "<=",
        "·": "*",
        "∈": "in",
        "ℝ": "R",
        "ⁿ": "^n",
        "ᵀ": "^T",
        "κ": "kappa",
        "μ": "mu",
        "σ": "sigma",
        "Φ": "Phi",
        "⁻¹": "^-1",
    }
    for src, dst in replacements.items():
        text = text.replace(src, dst)
    return text.encode("latin-1", "replace").decode("latin-1")


def generate_pdf_report(
    dataset_name: str,
    rank_info: Dict[str, Any],
    null_info: Dict[str, Any],
    range_info: Dict[str, Any],
    pca_info: Dict[str, Any],
    transform_info: Dict[str, Any],
    insights_info: Dict[str, Any],
) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.set_margins(left=12, top=12, right=12)
    pdf.add_page()

    content_w = pdf.w - pdf.l_margin - pdf.r_margin

    # Header banner
    pdf.set_fill_color(15, 23, 42)
    pdf.rect(0, 0, 210, 32, "F")
    pdf.set_text_color(248, 250, 252)
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_xy(12, 8)
    pdf.cell(content_w, 8, "AI Feature Transformation Analyzer", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(12)
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    pdf.cell(
        content_w,
        6,
        _safe_text(f"Analytical Report  |  Dataset: {dataset_name}  |  Generated: {timestamp}"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )

    pdf.ln(14)
    pdf.set_text_color(15, 23, 42)

    def section(title: str) -> None:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_text_color(30, 64, 175)
        pdf.cell(content_w, 8, _safe_text(title), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_draw_color(203, 213, 225)
        pdf.line(pdf.l_margin, pdf.get_y(), pdf.w - pdf.r_margin, pdf.get_y())
        pdf.ln(2)
        pdf.set_text_color(30, 41, 59)
        pdf.set_font("Helvetica", "", 9.5)

    def kv(label: str, value: str) -> None:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 9.5)
        pdf.cell(58, 6, _safe_text(label), new_x=XPos.RIGHT, new_y=YPos.TOP)
        pdf.set_font("Helvetica", "", 9.5)
        pdf.multi_cell(content_w - 58, 6, _safe_text(value), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    def paragraph(text: str, h: float = 5.5) -> None:
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(content_w, h, _safe_text(text), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    # 1. Rank-Nullity
    section("1. Rank-Nullity Theorem Verification")
    kv("Matrix Dimensions (m x n):", f"{rank_info['rows']} x {rank_info['cols']}")
    kv("Matrix Rank:", str(rank_info["rank"]))
    kv("Matrix Nullity:", str(rank_info["nullity"]))
    kv("Rank + Nullity:", f"{rank_info['rank_plus_nullity']} (Expected {rank_info['cols']})")
    kv("Theorem Verified:", "YES" if rank_info["theorem_verified"] else "NO")
    kv("Effective Tolerance:", f"{rank_info['effective_tolerance']:.3e}")
    pdf.ln(1)
    paragraph(rank_info["explanation"])
    pdf.ln(3)

    # 2. Null Space & Range
    section("2. Null Space and Range Analysis")
    kv("Null Space Basis Shape:", f"{null_info['basis_shape'][0]} x {null_info['basis_shape'][1]}")
    kv("Max |A @ N| Residual:", f"{null_info['max_abs_residual']:.3e}")
    kv("Range Basis Shape:", f"{range_info['basis_shape'][0]} x {range_info['basis_shape'][1]}")
    kv("Range Dimension:", f"{range_info['range_dimension']} inside R^{range_info['ambient_dimension']}")
    kv("Range Orthonormality Err:", f"{range_info['orthonormality_error']:.3e}")
    pdf.ln(1)
    paragraph(null_info["interpretation"])
    pdf.ln(3)

    # 3. Transformation
    section("3. Feature Transformation Summary")
    kv("Method:", transform_info["method"])
    kv("Classification:", transform_info["transformation_type"])
    kv("Formula:", transform_info["formula"])
    kv("Shape Change:", f"{transform_info['original_shape']} -> {transform_info['transformed_shape']}")
    kv("Rank Change:", f"{transform_info['before_rank']} -> {transform_info['after_rank']}")
    pdf.ln(1)
    paragraph(transform_info["explanation"])
    pdf.ln(3)

    # 4. PCA
    section("4. PCA and Dimensionality Reduction")
    kv("Selected Components:", f"{pca_info['selected_components']} / {pca_info['original_features']}")
    kv("Retained Variance:", f"{pca_info['retained_variance_pct']}%")
    kv("Components for >=90%:", str(pca_info["components_for_90_pct"]))
    kv("Components for >=95%:", str(pca_info["components_for_95_pct"]))
    pdf.ln(1)
    paragraph(pca_info["explanation"])
    pdf.ln(3)

    # 5. Data-Driven Insights
    section("5. Key Educational Insights")
    for item in insights_info["insights"]:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 9.5)
        pdf.multi_cell(
            content_w,
            5.5,
            _safe_text(f"- {item['title']} ({item['category']})"),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.set_font("Helvetica", "", 9)
        paragraph(f"  {item['message']}", h=5.0)
        pdf.ln(1)

    output = pdf.output()
    return bytes(output) if isinstance(output, (bytes, bytearray)) else output.encode("latin-1")


def generate_csv_bytes(matrix, columns: List[str]) -> bytes:
    df = pd.DataFrame(matrix, columns=columns)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return buf.getvalue().encode("utf-8")
