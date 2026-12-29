"""Dataset management endpoints."""
from __future__ import annotations

import io
from pathlib import Path
from typing import Optional
import pandas as pd
from fastapi import APIRouter, File, HTTPException, Query, UploadFile, status

from app.core.config import ALLOWED_EXTENSIONS, MAX_UPLOAD_SIZE_BYTES
from app.core.store import store
from app.schemas.models import CleanDatasetRequest, SampleLoadRequest, SelectionUpdateRequest
from app.services.dataset_service import build_dataset_summary, clean_dataset
from app.utils.sample_data import SAMPLE_METADATA, load_sample_dataset

router = APIRouter(prefix="/api/dataset", tags=["Dataset"])


@router.get("/samples")
def list_samples():
    return {
        "samples": [
            {"id": key, **meta}
            for key, meta in SAMPLE_METADATA.items()
        ]
    }


@router.get("/list")
def list_loaded_datasets():
    return {
        "datasets": store.list_datasets(),
        "history": store.get_history(limit=25),
    }


@router.post("/sample")
def load_sample(req: SampleLoadRequest):
    try:
        df, label, default_target = load_sample_dataset(req.name)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record = store.save_dataset(name=label, df=df, source="sample", target_column=default_target)
    store.add_history(
        action="Loaded sample dataset",
        dataset_name=label,
        summary=f"{df.shape[0]} rows × {df.shape[1]} columns",
        meta={"dataset_id": record.dataset_id},
    )
    return build_dataset_summary(record)


@router.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    filename = Path(file.filename or "").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV (.csv) files are supported.",
        )

    raw = await file.read()
    if len(raw) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum size of {MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unable to parse CSV file: {exc}",
        ) from exc

    if df.empty or df.shape[1] == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="CSV contains no rows or columns.")
    if df.shape[0] < 2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="CSV must contain at least 2 rows.")

    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    if not numeric_cols:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV must contain at least one numeric column for matrix analysis.",
        )

    default_target: Optional[str] = "target" if "target" in df.columns else None
    record = store.save_dataset(name=filename, df=df, source="upload", target_column=default_target)
    store.add_history(
        action="Uploaded CSV",
        dataset_name=filename,
        summary=f"{df.shape[0]} rows × {df.shape[1]} columns",
        meta={"dataset_id": record.dataset_id},
    )
    return build_dataset_summary(record)


@router.get("/preview")
def preview_dataset(
    dataset_id: Optional[str] = Query(default=None),
    rows: int = Query(default=12, ge=1, le=100),
):
    record = store.get_dataset(dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    return build_dataset_summary(record, preview_rows=rows)


@router.post("/select")
def update_selection(req: SelectionUpdateRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset not found.")

    if req.target_column is not None:
        if req.target_column in ("", "None"):
            record.target_column = None
        elif req.target_column in record.df.columns:
            record.target_column = req.target_column
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Target column '{req.target_column}' does not exist in dataset.",
            )

    if req.selected_features is not None:
        numeric_cols = set(record.df.select_dtypes(include="number").columns.tolist())
        valid = [c for c in req.selected_features if c in numeric_cols and c != record.target_column]
        if not valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Select at least one valid numeric feature column (excluding target).",
            )
        record.selected_features = valid
    else:
        numeric_cols = record.df.select_dtypes(include="number").columns.tolist()
        record.selected_features = [c for c in numeric_cols if c != record.target_column]

    store.set_active(record.dataset_id)
    return build_dataset_summary(record)


@router.post("/clean")
def clean_active_dataset(req: CleanDatasetRequest):
    record = store.get_dataset(req.dataset_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active dataset found.")
    try:
        logs = clean_dataset(
            record,
            drop_duplicates=req.drop_duplicates,
            missing_strategy=req.missing_strategy,
            drop_constant_columns=req.drop_constant_columns,
            reset_original=req.reset_original,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    store.add_history(
        action="Cleaned dataset",
        dataset_name=record.name,
        summary="; ".join(logs),
        meta={"dataset_id": record.dataset_id},
    )
    summary = build_dataset_summary(record)
    summary["applied_actions"] = logs
    return summary
