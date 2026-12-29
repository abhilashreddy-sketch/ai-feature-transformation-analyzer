"""Data-driven educational AI insights generator (no fabricated conclusions)."""
from __future__ import annotations

from typing import Any, Dict, List
import pandas as pd

from app.services.math_engine import compute_rank_nullity
from app.services.pca_service import compute_correlation_and_distributions, compute_pca_analysis


def generate_insights(
    feature_df: pd.DataFrame,
    dataset_name: str,
    tolerance: float | None = None,
) -> Dict[str, Any]:
    X = feature_df.to_numpy(dtype=float)
    names = list(feature_df.columns)
    rank_info = compute_rank_nullity(X, feature_names=names, tol=tolerance)
    corr_info = compute_correlation_and_distributions(feature_df)
    pca_info = compute_pca_analysis(X, names, n_components=min(3, X.shape[1], X.shape[0]), standardize=True)

    insights: List[Dict[str, str]] = []

    # 1. Rank & Nullity insight
    if rank_info["nullity"] == 0:
        insights.append(
            {
                "category": "Rank & Independence",
                "severity": "success",
                "title": "Full Column Rank Achieved",
                "message": (
                    f"All {rank_info['cols']} selected features in '{dataset_name}' are linearly independent "
                    f"(rank = {rank_info['rank']}, nullity = 0, verified: {rank_info['rank']} + 0 = {rank_info['cols']}). "
                    "The null space contains only the zero vector."
                ),
            }
        )
    else:
        dep_list = ", ".join(rank_info["dependent_features"][:5])
        insights.append(
            {
                "category": "Rank & Independence",
                "severity": "warning",
                "title": f"{rank_info['nullity']} Linearly Dependent Dimension(s) Detected",
                "message": (
                    f"Out of {rank_info['cols']} columns, only {rank_info['rank']} are linearly independent "
                    f"(Rank–Nullity: {rank_info['rank']} + {rank_info['nullity']} = {rank_info['cols']}). "
                    f"Candidate redundant features: {dep_list}."
                ),
            }
        )

    # 2. Conditioning / Near-collinearity insight
    cond = rank_info["full_condition_number"]
    if cond is not None and cond > 1e4:
        insights.append(
            {
                "category": "Numerical Stability",
                "severity": "warning",
                "title": f"High Condition Number ({cond:.2e})",
                "message": (
                    "The ratio between the largest and smallest singular value is large. "
                    "This suggests strong near-collinearity or very different feature scales; "
                    "standardizing features before linear modeling or PCA is recommended."
                ),
            }
        )
    elif cond is not None:
        insights.append(
            {
                "category": "Numerical Stability",
                "severity": "info",
                "title": f"Well-Conditioned Feature Matrix (κ = {cond:.2f})",
                "message": (
                    "The singular value spectrum does not show severe ill-conditioning, "
                    "so numerical linear solves and matrix decompositions are stable."
                ),
            }
        )

    # 3. Correlation insight
    strong_pairs = corr_info["strong_pairs"]
    if strong_pairs:
        top = strong_pairs[0]
        insights.append(
            {
                "category": "Feature Correlation",
                "severity": "warning" if len(strong_pairs) >= 3 else "info",
                "title": f"{len(strong_pairs)} Strongly Correlated Feature Pair(s) (|r| ≥ 0.70)",
                "message": (
                    f"Strongest pair: '{top['feature_a']}' and '{top['feature_b']}' with r = {top['correlation']}. "
                    "Highly correlated columns share overlapping information and motivate PCA or feature selection."
                ),
            }
        )
    else:
        insights.append(
            {
                "category": "Feature Correlation",
                "severity": "success",
                "title": "No Strong Pairwise Linear Correlations (|r| ≥ 0.70)",
                "message": (
                    "All feature pairs exhibit low-to-moderate linear correlation, though higher-order "
                    "multivariate dependence is still captured by SVD and null-space analysis."
                ),
            }
        )

    # 4. PCA Variance Retention insight
    k95 = pca_info["components_for_95_pct"]
    k90 = pca_info["components_for_90_pct"]
    n = pca_info["original_features"]
    insights.append(
        {
            "category": "Dimensionality Reduction",
            "severity": "info",
            "title": f"{k95} of {n} Components Retain ≥95% Variance",
            "message": (
                f"PCA needs {k90} component(s) for ≥90% variance and {k95} component(s) for ≥95% variance "
                f"(first {pca_info['selected_components']} PC(s) retain {pca_info['retained_variance_pct']}%). "
                "Reducing dimensions lowers overfitting and storage cost, at the trade-off of reduced direct feature interpretability."
            ),
        }
    )

    # 5. Modeling guidance
    insights.append(
        {
            "category": "ML Engineering Guidance",
            "severity": "info",
            "title": "Potential Benefits & Risks of Dimensionality Reduction",
            "message": (
                "Benefits: removes collinear redundancy, speeds up model training, and enables 2D/3D visualization. "
                "Risks: discarding low-variance directions can drop subtle predictive signals (especially if the target "
                "aligns with a small-variance component), and PCA axes are linear combinations rather than raw units."
            ),
        }
    )

    return {
        "dataset_name": dataset_name,
        "summary_metrics": {
            "samples": rank_info["rows"],
            "features": rank_info["cols"],
            "rank": rank_info["rank"],
            "nullity": rank_info["nullity"],
            "theorem_verified": rank_info["theorem_verified"],
            "strong_correlations": len(strong_pairs),
            "components_for_90_pct": k90,
            "components_for_95_pct": k95,
            "pca_top_variance_pct": pca_info["retained_variance_pct"],
        },
        "top_correlated_pairs": strong_pairs[:6],
        "insights": insights,
    }
