"""PCA and dimensionality reduction analysis service."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

from app.services.math_engine import validate_matrix


def compute_pca_analysis(
    X: np.ndarray,
    feature_names: List[str],
    target_values: Optional[pd.Series] = None,
    n_components: int = 3,
    standardize: bool = True,
) -> Dict[str, Any]:
    X = validate_matrix(X, min_rows=2, min_cols=1)
    m, n = X.shape
    max_k = int(min(m, n))
    k = max(1, min(int(n_components), max_k))

    if standardize:
        scaler = StandardScaler()
        X_proc = scaler.fit_transform(X)
    else:
        X_proc = X - np.mean(X, axis=0, keepdims=True)

    # Full PCA for scree plot & variance comparison
    pca_full = PCA(n_components=max_k)
    coords_full = pca_full.fit_transform(X_proc)

    evr = pca_full.explained_variance_ratio_
    cum_evr = np.cumsum(evr)
    ev = pca_full.explained_variance_

    labels: Optional[List[str]] = None
    if target_values is not None and len(target_values) == m:
        labels = [str(v) if pd.notna(v) else "Missing" for v in target_values.tolist()]

    # Subsample points cleanly for huge datasets while keeping visuals snappy
    max_points = 800
    if m > max_points:
        rng = np.random.default_rng(42)
        idx = np.sort(rng.choice(m, size=max_points, replace=False))
    else:
        idx = np.arange(m)

    scatter_2d = {
        "x": np.round(coords_full[idx, 0], 5).tolist(),
        "y": np.round(coords_full[idx, 1], 5).tolist() if max_k >= 2 else [0.0] * len(idx),
        "labels": [labels[i] for i in idx] if labels else None,
        "has_2d": bool(max_k >= 2),
        "sampled": bool(m > max_points),
        "shown_points": int(len(idx)),
        "total_points": int(m),
    }

    scatter_3d = {
        "x": np.round(coords_full[idx, 0], 5).tolist(),
        "y": np.round(coords_full[idx, 1], 5).tolist() if max_k >= 2 else [0.0] * len(idx),
        "z": np.round(coords_full[idx, 2], 5).tolist() if max_k >= 3 else [0.0] * len(idx),
        "labels": [labels[i] for i in idx] if labels else None,
        "has_3d": bool(max_k >= 3),
    }

    # Component loadings for top k components (capped at 10 for readability)
    loadings_k = min(k, 10)
    loadings = []
    for ci in range(loadings_k):
        weights = pca_full.components_[ci]
        order = np.argsort(np.abs(weights))[::-1][: min(6, n)]
        loadings.append(
            {
                "component": f"PC{ci + 1}",
                "explained_variance_ratio": float(evr[ci]),
                "top_features": [
                    {"feature": feature_names[j], "loading": round(float(weights[j]), 5)}
                    for j in order
                ],
            }
        )

    # Components needed for common thresholds
    k_90 = int(np.searchsorted(cum_evr, 0.90) + 1) if cum_evr[-1] >= 0.90 else max_k
    k_95 = int(np.searchsorted(cum_evr, 0.95) + 1) if cum_evr[-1] >= 0.95 else max_k
    k_99 = int(np.searchsorted(cum_evr, 0.99) + 1) if cum_evr[-1] >= 0.99 else max_k

    # Table comparing component counts
    comparison = [
        {
            "components": i + 1,
            "explained_variance_pct": round(float(evr[i] * 100), 2),
            "cumulative_variance_pct": round(float(cum_evr[i] * 100), 2),
            "dimensionality_reduction_pct": round(float((1 - (i + 1) / n) * 100), 2),
        }
        for i in range(min(max_k, 15))
    ]

    return {
        "rows": int(m),
        "original_features": int(n),
        "max_components": max_k,
        "selected_components": k,
        "standardize": standardize,
        "retained_variance_ratio": float(cum_evr[k - 1]),
        "retained_variance_pct": round(float(cum_evr[k - 1] * 100), 2),
        "components_for_90_pct": min(k_90, max_k),
        "components_for_95_pct": min(k_95, max_k),
        "components_for_99_pct": min(k_99, max_k),
        "components": [f"PC{i + 1}" for i in range(max_k)],
        "explained_variance": [round(float(v), 6) for v in ev],
        "explained_variance_ratio": [round(float(v), 6) for v in evr],
        "cumulative_variance_ratio": [round(float(v), 6) for v in cum_evr],
        "scatter_2d": scatter_2d,
        "scatter_3d": scatter_3d,
        "loadings": loadings,
        "comparison": comparison,
        "formula": "Z = X_centered · W_k",
        "explanation": (
            f"Retaining {k} principal component(s) out of {n} original feature(s) preserves "
            f"{float(cum_evr[k - 1] * 100):.2f}% of the total variance "
            f"(reducing dimensionality by {((n - k) / n) * 100:.1f}%)."
        ),
    }


def compute_correlation_and_distributions(
    feature_df: pd.DataFrame,
) -> Dict[str, Any]:
    """Compute Pearson correlation matrix, top pairs, and feature histogram distributions."""
    cols = list(feature_df.columns)
    corr_df = feature_df.corr(numeric_only=True).fillna(0.0)
    z = np.round(corr_df.to_numpy(dtype=float), 4).tolist()

    strong_pairs = []
    for i in range(len(cols)):
        for j in range(i + 1, len(cols)):
            val = float(corr_df.iloc[i, j])
            if abs(val) >= 0.7:
                strong_pairs.append(
                    {
                        "feature_a": cols[i],
                        "feature_b": cols[j],
                        "correlation": round(val, 4),
                        "abs_correlation": round(abs(val), 4),
                    }
                )
    strong_pairs.sort(key=lambda x: x["abs_correlation"], reverse=True)

    # Histogram bins for up to 16 numeric features
    distributions = []
    for col in cols[:16]:
        vals = feature_df[col].to_numpy(dtype=float)
        counts, edges = np.histogram(vals, bins=min(18, max(5, int(np.sqrt(len(vals))))))
        centers = 0.5 * (edges[:-1] + edges[1:])
        distributions.append(
            {
                "feature": col,
                "bin_centers": np.round(centers, 4).tolist(),
                "counts": counts.astype(int).tolist(),
                "mean": round(float(np.mean(vals)), 4),
                "std": round(float(np.std(vals)), 4),
                "skew": round(float(pd.Series(vals).skew()), 4) if len(vals) > 2 else 0.0,
            }
        )

    return {
        "features": cols,
        "matrix": z,
        "strong_pairs": strong_pairs[:25],
        "distributions": distributions,
    }
