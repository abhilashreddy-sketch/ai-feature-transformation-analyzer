"""Dataset inspection, validation, cleaning, and feature extraction services."""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import pandas as pd

from app.core.store import DatasetRecord
from app.services.math_engine import compute_rank_nullity, validate_matrix


def build_dataset_summary(record: DatasetRecord, preview_rows: int = 12) -> Dict[str, Any]:
    df = record.df
    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    categorical_cols = [c for c in df.columns if c not in numeric_cols]
    missing_counts = {col: int(df[col].isna().sum()) for col in df.columns}
    total_missing = int(sum(missing_counts.values()))
    duplicate_rows = int(df.duplicated().sum())

    # Safe JSON serialization for preview rows (replace NaN/Inf with Python None)
    preview_df = df.head(preview_rows).replace([np.inf, -np.inf], np.nan)
    preview_records = []
    for rec in preview_df.to_dict(orient="records"):
        clean_rec = {}
        for k, v in rec.items():
            if v is None or (isinstance(v, float) and not np.isfinite(v)) or pd.isna(v):
                clean_rec[k] = None
            elif isinstance(v, (np.integer,)):
                clean_rec[k] = int(v)
            elif isinstance(v, (np.floating,)):
                clean_rec[k] = float(v)
            else:
                clean_rec[k] = v
        preview_records.append(clean_rec)

    # Summary statistics for numeric columns
    numeric_stats: List[Dict[str, Any]] = []
    for col in numeric_cols[:40]:
        series = df[col].replace([np.inf, -np.inf], np.nan).dropna()
        if series.empty:
            continue
        numeric_stats.append(
            {
                "column": col,
                "count": int(series.count()),
                "missing": missing_counts[col],
                "mean": round(float(series.mean()), 4),
                "std": round(float(series.std(ddof=0)), 4),
                "min": round(float(series.min()), 4),
                "median": round(float(series.median()), 4),
                "max": round(float(series.max()), 4),
            }
        )

    # Attempt quick rank/nullity summary on currently selected features
    rank_summary = None
    try:
        feature_df, X, _ = extract_feature_matrix(
            record,
            features=record.selected_features,
            target_column=record.target_column,
            auto_impute=True,
        )
        rank_summary = compute_rank_nullity(X, feature_names=list(feature_df.columns))
    except ValueError:
        rank_summary = None

    return {
        "dataset_id": record.dataset_id,
        "name": record.name,
        "source": record.source,
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "all_columns": list(df.columns),
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
        "target_column": record.target_column,
        "selected_features": record.selected_features,
        "missing_counts": missing_counts,
        "total_missing": total_missing,
        "duplicate_rows": duplicate_rows,
        "cleaning_log": record.cleaning_log,
        "preview": preview_records,
        "numeric_stats": numeric_stats,
        "rank_summary": rank_summary,
        "dtypes": {col: str(df[col].dtype) for col in df.columns},
    }


def extract_feature_matrix(
    record: DatasetRecord,
    features: Optional[List[str]] = None,
    target_column: Optional[str] = None,
    auto_impute: bool = True,
) -> Tuple[pd.DataFrame, np.ndarray, Optional[pd.Series]]:
    """Extract clean numeric feature matrix X and optional target series y."""
    df = record.df
    if df.empty:
        raise ValueError("The active dataset is empty.")

    target = target_column if target_column is not None else record.target_column
    if target == "" or target == "None":
        target = None

    y: Optional[pd.Series] = None
    if target and target in df.columns:
        y = df[target].copy()

    numeric_all = df.select_dtypes(include="number").columns.tolist()
    chosen = features if (features is not None and len(features) > 0) else record.selected_features
    if not chosen:
        chosen = [c for c in numeric_all if c != target]

    valid_cols = [c for c in chosen if c in df.columns and c != target]
    if not valid_cols:
        valid_cols = [c for c in numeric_all if c != target]
    if not valid_cols:
        raise ValueError("No usable numeric feature columns found after excluding target.")

    sub = df[valid_cols].apply(pd.to_numeric, errors="coerce").replace([np.inf, -np.inf], np.nan)
    sub = sub.dropna(axis=1, how="all")
    if sub.shape[1] == 0:
        raise ValueError("All selected feature columns contain only non-numeric or missing values.")

    if auto_impute:
        medians = sub.median(numeric_only=True)
        sub = sub.fillna(medians).fillna(0.0)
    else:
        if sub.isna().any().any():
            raise ValueError("Feature matrix contains missing values. Clean the dataset first.")

    if sub.shape[0] < 2:
        raise ValueError("At least 2 observations (rows) are required for analysis.")

    X = validate_matrix(sub.to_numpy(dtype=float), min_rows=2, min_cols=1)
    return sub, X, y


def clean_dataset(
    record: DatasetRecord,
    drop_duplicates: bool = False,
    missing_strategy: str = "median",
    drop_constant_columns: bool = False,
    reset_original: bool = False,
) -> List[str]:
    """Clean dataset in place and return log messages describing applied steps."""
    logs: List[str] = []
    if reset_original:
        record.df = record.original_df.copy()
        record.cleaning_log = ["Dataset restored to original uploaded state."]
        numeric_cols = record.df.select_dtypes(include="number").columns.tolist()
        record.selected_features = [c for c in numeric_cols if c != record.target_column]
        return list(record.cleaning_log)

    df = record.df.copy()
    initial_rows, initial_cols = df.shape

    if drop_duplicates:
        before = len(df)
        df = df.drop_duplicates().reset_index(drop=True)
        removed = before - len(df)
        logs.append(f"Removed {removed} duplicate row(s).")

    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    categorical_cols = [c for c in df.columns if c not in numeric_cols]

    if missing_strategy == "drop_rows":
        before = len(df)
        df = df.dropna().reset_index(drop=True)
        logs.append(f"Dropped {before - len(df)} row(s) containing missing values.")
    elif missing_strategy in ("mean", "median", "zero"):
        filled_total = 0
        for col in numeric_cols:
            na_count = int(df[col].isna().sum())
            if na_count > 0:
                if missing_strategy == "mean":
                    val = float(df[col].mean()) if not df[col].dropna().empty else 0.0
                elif missing_strategy == "median":
                    val = float(df[col].median()) if not df[col].dropna().empty else 0.0
                else:
                    val = 0.0
                df[col] = df[col].fillna(val)
                filled_total += na_count
        for col in categorical_cols:
            na_count = int(df[col].isna().sum())
            if na_count > 0:
                mode_vals = df[col].mode(dropna=True)
                fill_val = mode_vals.iloc[0] if not mode_vals.empty else "Unknown"
                df[col] = df[col].fillna(fill_val)
                filled_total += na_count
        if filled_total > 0:
            logs.append(f"Imputed {filled_total} missing cell(s) using '{missing_strategy}' strategy.")
        else:
            logs.append("No missing values required imputation.")

    if drop_constant_columns:
        constant_cols = [
            c for c in df.columns if c != record.target_column and df[c].nunique(dropna=True) <= 1
        ]
        if constant_cols:
            df = df.drop(columns=constant_cols)
            logs.append(f"Dropped constant column(s): {', '.join(constant_cols)}.")
        else:
            logs.append("No constant feature columns found.")

    if df.shape[0] < 2:
        raise ValueError("Cleaning would leave fewer than 2 rows. Choose a less aggressive strategy.")

    record.df = df
    new_numeric = df.select_dtypes(include="number").columns.tolist()
    record.selected_features = [c for c in record.selected_features if c in new_numeric and c != record.target_column]
    if not record.selected_features:
        record.selected_features = [c for c in new_numeric if c != record.target_column]

    if not logs:
        logs.append(f"No changes needed ({initial_rows} rows × {initial_cols} columns).")
    record.cleaning_log.extend(logs)
    return logs
