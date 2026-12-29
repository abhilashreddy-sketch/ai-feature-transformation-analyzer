"""Feature transformation service: affine, linear, and nonlinear operations."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import MinMaxScaler, PolynomialFeatures, StandardScaler

from app.services.math_engine import compute_rank_nullity, validate_matrix


def _matrix_stats(M: np.ndarray, col_names: List[str]) -> List[Dict[str, Any]]:
    stats = []
    for i, name in enumerate(col_names[:20]):
        col = M[:, i]
        stats.append(
            {
                "feature": name,
                "mean": round(float(np.mean(col)), 4),
                "std": round(float(np.std(col)), 4),
                "min": round(float(np.min(col)), 4),
                "max": round(float(np.max(col)), 4),
            }
        )
    return stats


def apply_feature_transformation(
    X: np.ndarray,
    feature_names: List[str],
    method: str,
    n_components: int = 2,
    minmax_min: float = 0.0,
    minmax_max: float = 1.0,
    poly_degree: int = 2,
    custom_matrix: Optional[List[List[float]]] = None,
    tolerance: Optional[float] = None,
) -> Dict[str, Any]:
    """Transform feature matrix X and return transformed data plus mathematical metadata."""
    X = validate_matrix(X, min_rows=2, min_cols=1)
    m, n = X.shape

    before_rank = compute_rank_nullity(X, feature_names=feature_names, tol=tolerance)
    out_names: List[str] = []
    formula = ""
    transformation_type = ""
    explanation = ""
    extra: Dict[str, Any] = {}

    if method == "standardize":
        scaler = StandardScaler()
        Z = scaler.fit_transform(X)
        out_names = [f"{name}_z" for name in feature_names]
        transformation_type = "Affine Preprocessing"
        formula = "Z = (X - μ) D⁻¹"
        explanation = (
            "Standardization subtracts each feature mean μ (centering/translation) and divides by "
            "its standard deviation σ. Because of the translation by -μ, it is technically an affine "
            "preprocessing map rather than a purely linear transformation."
        )
        extra = {
            "means": np.round(scaler.mean_, 6).tolist(),
            "stds": np.round(scaler.scale_, 6).tolist(),
        }

    elif method == "minmax":
        if minmax_min >= minmax_max:
            raise ValueError("Min-Max upper bound must be strictly greater than lower bound.")
        scaler = MinMaxScaler(feature_range=(minmax_min, minmax_max))
        Z = scaler.fit_transform(X)
        out_names = [f"{name}_mm" for name in feature_names]
        transformation_type = "Affine Preprocessing"
        formula = "Z = a + ((X - X_min) / (X_max - X_min)) · (b - a)"
        explanation = (
            f"Min-Max scaling maps each feature into [{minmax_min}, {minmax_max}]. "
            "Like standardization, shifting by X_min makes this an affine map."
        )
        extra = {"range": [minmax_min, minmax_max]}

    elif method == "pca":
        k = max(1, min(int(n_components), m, n))
        scaler = StandardScaler()
        X_centered = scaler.fit_transform(X)
        pca = PCA(n_components=k)
        Z = pca.fit_transform(X_centered)
        out_names = [f"PC{i + 1}" for i in range(k)]
        transformation_type = "Linear Projection (after centering)"
        formula = "Z = X_centered · W_k"
        explanation = (
            f"After centering and standardizing X, PCA applies the linear projection matrix W_{k} "
            f"whose columns are the top {k} orthogonal eigenvectors of the covariance matrix. "
            f"Retains {float(np.sum(pca.explained_variance_ratio_) * 100):.2f}% of total variance."
        )
        extra = {
            "explained_variance_ratio": np.round(pca.explained_variance_ratio_, 6).tolist(),
            "cumulative_variance": np.round(np.cumsum(pca.explained_variance_ratio_), 6).tolist(),
            "projection_matrix_shape": [int(pca.components_.T.shape[0]), int(pca.components_.T.shape[1])],
        }

    elif method == "polynomial":
        if n > 15 and poly_degree == 3:
            raise ValueError("Degree-3 polynomial expansion on >15 features causes combinatorial explosion. Select <=15 features or use degree 2.")
        if n > 35:
            raise ValueError("Polynomial expansion on >35 features produces too many columns. Select a smaller feature subset.")
        poly = PolynomialFeatures(degree=poly_degree, include_bias=False)
        Z = poly.fit_transform(X)
        out_names = list(poly.get_feature_names_out(feature_names))
        transformation_type = "Nonlinear Feature Expansion"
        formula = f"Φ(x) = [x_i, x_i x_j, ...] (degree ≤ {poly_degree})"
        explanation = (
            f"Degree-{poly_degree} polynomial expansion constructs squared and interaction terms. "
            "Because products like x₁x₂ violate additivity and homogeneity, Φ is nonlinear in the original features."
        )
        extra = {"degree": poly_degree, "added_features": int(Z.shape[1] - n)}

    elif method == "custom_projection":
        if not custom_matrix:
            raise ValueError("Provide a custom projection matrix W with n rows matching the selected features.")
        W = validate_matrix(custom_matrix, min_rows=1, min_cols=1)
        if W.shape[0] != n:
            raise ValueError(
                f"Custom projection matrix has {W.shape[0]} rows, but {n} features are selected. "
                f"Matrix W must have shape ({n} × k)."
            )
        Z = X @ W
        k = W.shape[1]
        out_names = [f"Proj_{i + 1}" for i in range(k)]
        transformation_type = "Pure Linear Transformation"
        formula = "Z = X · W"
        explanation = (
            f"Direct matrix multiplication Z = XW maps each observation from R^{n} into R^{k}. "
            "This satisfies both additivity T(u+v) = T(u)+T(v) and homogeneity T(cu) = cT(u)."
        )
        extra = {"projection_matrix_shape": [int(W.shape[0]), int(W.shape[1])]}

    else:
        raise ValueError(f"Unsupported transformation method '{method}'.")

    after_rank = compute_rank_nullity(Z, feature_names=out_names, tol=tolerance)

    preview_rows = min(10, m)
    preview_cols_in = min(12, n)
    preview_cols_out = min(12, Z.shape[1])

    input_df_preview = pd.DataFrame(
        np.round(X[:preview_rows, :preview_cols_in], 5),
        columns=feature_names[:preview_cols_in],
    ).to_dict(orient="records")
    output_df_preview = pd.DataFrame(
        np.round(Z[:preview_rows, :preview_cols_out], 5),
        columns=out_names[:preview_cols_out],
    ).to_dict(orient="records")

    return {
        "method": method,
        "transformation_type": transformation_type,
        "formula": formula,
        "explanation": explanation,
        "original_shape": [int(m), int(n)],
        "transformed_shape": [int(Z.shape[0]), int(Z.shape[1])],
        "original_features": feature_names[:preview_cols_in],
        "transformed_features": out_names[:preview_cols_out],
        "all_transformed_features": out_names,
        "input_preview": input_df_preview,
        "output_preview": output_df_preview,
        "before_stats": _matrix_stats(X, feature_names),
        "after_stats": _matrix_stats(Z, out_names),
        "before_rank": before_rank["rank"],
        "before_nullity": before_rank["nullity"],
        "after_rank": after_rank["rank"],
        "after_nullity": after_rank["nullity"],
        "extra": extra,
        "transformed_matrix": Z,  # stripped before JSON response, reused for CSV export
    }
