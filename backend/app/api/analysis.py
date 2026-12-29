"""Linear algebra, PCA, correlation, and AI insights analysis endpoints."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from app.core.store import store
from app.schemas.models import AnalysisRequest, PCARequest
from app.services.dataset_service import extract_feature_matrix
from app.services.insights_service import generate_insights
from app.services.math_engine import compute_null_space, compute_range_basis, compute_rank_nullity
from app.services.pca_service import compute_correlation_and_distributions, compute_pca_analysis

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])


@router.post("/rank")
def rank_analysis(req: AnalysisRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, X, _ = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        result = compute_rank_nullity(X, feature_names=list(feature_df.columns), tol=req.tolerance)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    store.add_history(
        action="Rank-Nullity analysis",
        dataset_name=record.name,
        summary=f"rank={result['rank']}, nullity={result['nullity']}, cols={result['cols']}",
    )
    return result


@router.post("/null-space")
def null_space_analysis(req: AnalysisRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, X, _ = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        result = compute_null_space(X, feature_names=list(feature_df.columns), tol=req.tolerance)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return result


@router.post("/range")
def range_analysis(req: AnalysisRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        _, X, _ = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        result = compute_range_basis(X, tol=req.tolerance)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return result


@router.post("/pca")
def pca_analysis(req: PCARequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, X, y = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        result = compute_pca_analysis(
            X=X,
            feature_names=list(feature_df.columns),
            target_values=y,
            n_components=req.n_components,
            standardize=req.standardize,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    store.add_history(
        action="PCA analysis",
        dataset_name=record.name,
        summary=f"{result['selected_components']} PCs retain {result['retained_variance_pct']}% variance",
    )
    return result


@router.post("/correlation")
def correlation_analysis(req: AnalysisRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, _, _ = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        return compute_correlation_and_distributions(feature_df)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/insights")
def insights_analysis(req: AnalysisRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, _, _ = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        return generate_insights(feature_df, dataset_name=record.name, tolerance=req.tolerance)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
