"""Feature and matrix linear transformation endpoints."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from app.core.store import store
from app.schemas.models import LinearTransformRequest, TransformationRequest
from app.services.dataset_service import extract_feature_matrix
from app.services.math_engine import apply_linear_transformation
from app.services.transformation_service import apply_feature_transformation

router = APIRouter(prefix="/api/transformation", tags=["Transformation"])


@router.post("/apply")
def transform_features_endpoint(req: TransformationRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        feature_df, X, _ = extract_feature_matrix(record, features=req.features, target_column=req.target_column)
        result = apply_feature_transformation(
            X=X,
            feature_names=list(feature_df.columns),
            method=req.method,
            n_components=req.n_components,
            minmax_min=req.minmax_min,
            minmax_max=req.minmax_max,
            poly_degree=req.poly_degree,
            custom_matrix=req.custom_matrix,
            tolerance=req.tolerance,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    result.pop("transformed_matrix", None)
    store.add_history(
        action=f"Applied {req.method}",
        dataset_name=record.name,
        summary=f"{result['original_shape']} → {result['transformed_shape']}",
        meta={"method": req.method, "type": result["transformation_type"]},
    )
    return result


@router.post("/linear")
def linear_transform_endpoint(req: LinearTransformRequest):
    try:
        result = apply_linear_transformation(
            matrix=req.matrix,
            vectors=req.vectors,
            u=req.u,
            v=req.v,
            scalar=req.scalar,
            tol=req.tolerance,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    dataset_preview = None
    if req.apply_to_dataset:
        record = store.get_dataset(req.dataset_id)
        if record is not None:
            try:
                feature_df, X, _ = extract_feature_matrix(record, features=req.features)
                import numpy as np

                A = np.asarray(req.matrix, dtype=float)
                if A.shape[1] != X.shape[1]:
                    raise ValueError(
                        f"Matrix column count ({A.shape[1]}) must match selected feature count ({X.shape[1]}) "
                        "to transform dataset rows T(x) = Ax."
                    )
                Z = (A @ X.T).T
                dataset_preview = {
                    "original_shape": [int(X.shape[0]), int(X.shape[1])],
                    "transformed_shape": [int(Z.shape[0]), int(Z.shape[1])],
                    "feature_names": list(feature_df.columns),
                    "preview_rows": np.round(Z[:8, : min(8, Z.shape[1])], 5).tolist(),
                }
            except ValueError as exc:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    result["dataset_transform"] = dataset_preview
    return result
