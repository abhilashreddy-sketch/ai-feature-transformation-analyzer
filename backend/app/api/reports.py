"""Report export endpoints (PDF, CSV, JSON)."""
from __future__ import annotations

import json
import re
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import Response

from app.core.store import store
from app.schemas.models import ReportExportRequest
from app.services.dataset_service import extract_feature_matrix
from app.services.insights_service import generate_insights
from app.services.math_engine import compute_null_space, compute_range_basis, compute_rank_nullity
from app.services.pca_service import compute_pca_analysis
from app.services.report_service import generate_csv_bytes, generate_pdf_report
from app.services.transformation_service import apply_feature_transformation

router = APIRouter(prefix="/api/reports", tags=["Reports"])


def _safe_filename(name: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]+", "_", name).strip("_") or "dataset"


@router.post("/export")
def export_report(req: ReportExportRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, X, y = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        names = list(feature_df.columns)
        rank_info = compute_rank_nullity(X, feature_names=names, tol=req.tolerance)
        null_info = compute_null_space(X, feature_names=names, tol=req.tolerance)
        range_info = compute_range_basis(X, tol=req.tolerance)
        pca_info = compute_pca_analysis(X, names, target_values=y, n_components=min(req.n_components, X.shape[1], X.shape[0]))
        transform_info = apply_feature_transformation(
            X, names, method=req.method, n_components=req.n_components, tolerance=req.tolerance
        )
        insights_info = generate_insights(feature_df, dataset_name=record.name, tolerance=req.tolerance)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    slug = _safe_filename(record.name)

    if req.format == "csv":
        Z = transform_info["transformed_matrix"]
        csv_bytes = generate_csv_bytes(Z, transform_info["all_transformed_features"])
        return Response(
            content=csv_bytes,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{slug}_{req.method}.csv"'},
        )

    transform_info.pop("transformed_matrix", None)

    if req.format == "json":
        payload = {
            "dataset": record.name,
            "rank_nullity": rank_info,
            "null_space": null_info,
            "range_analysis": range_info,
            "pca": pca_info,
            "transformation": transform_info,
            "insights": insights_info,
        }
        return Response(
            content=json.dumps(payload, indent=2).encode("utf-8"),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{slug}_metrics.json"'},
        )

    pdf_bytes = generate_pdf_report(
        dataset_name=record.name,
        rank_info=rank_info,
        null_info=null_info,
        range_info=range_info,
        pca_info=pca_info,
        transform_info=transform_info,
        insights_info=insights_info,
    )
    store.add_history(
        action="Exported PDF report",
        dataset_name=record.name,
        summary=f"Included {req.method} transformation & Rank–Nullity proof",
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{slug}_report.pdf"'},
    )
