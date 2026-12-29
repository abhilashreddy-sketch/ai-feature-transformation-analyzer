"""Core numerical linear algebra engine for AI Feature Transformation Analyzer.

All computations are performed strictly via NumPy/SciPy with explicit numerical
tolerance handling. No arbitrary user code is ever executed.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple
import numpy as np
from scipy.linalg import qr as scipy_qr


def validate_matrix(A: Any, min_rows: int = 1, min_cols: int = 1) -> np.ndarray:
    """Validate and convert input to a finite 2D float64 NumPy array."""
    try:
        arr = np.asarray(A, dtype=float)
    except (TypeError, ValueError) as exc:
        raise ValueError("Matrix must contain only numeric values.") from exc

    if arr.ndim != 2:
        raise ValueError("Input must be a 2D matrix.")
    if arr.shape[0] < min_rows or arr.shape[1] < min_cols:
        raise ValueError(f"Matrix must have at least {min_rows} row(s) and {min_cols} column(s).")
    if not np.isfinite(arr).all():
        raise ValueError("Matrix contains NaN or infinite values. Clean the dataset first.")
    return arr


def _resolve_tolerance(s: np.ndarray, shape: Tuple[int, int], tol: Optional[float] = None) -> float:
    """Compute effective singular-value threshold matching NumPy's convention."""
    if tol is not None:
        if tol <= 0:
            raise ValueError("Tolerance must be a positive number.")
        return float(tol)
    if s.size == 0 or s[0] == 0.0:
        return float(np.finfo(float).eps * max(shape))
    return float(s[0] * max(shape) * np.finfo(float).eps)


def compute_rank_nullity(
    A: Any,
    feature_names: Optional[List[str]] = None,
    tol: Optional[float] = None,
) -> Dict[str, Any]:
    """Compute rank, nullity, SVD spectrum, theorem verification, and column independence."""
    M = validate_matrix(A, min_rows=1, min_cols=1)
    m, n = M.shape
    U, s, Vt = np.linalg.svd(M, full_matrices=False)
    effective_tol = _resolve_tolerance(s, M.shape, tol)
    rank = int(np.sum(s > effective_tol))
    nullity = int(n - rank)
    theorem_verified = bool(rank + nullity == n)

    if feature_names is None or len(feature_names) != n:
        feature_names = [f"Feature_{i + 1}" for i in range(n)]

    # Column-pivoted QR identifies a linearly independent pivot subset of columns
    independent_features: List[str] = []
    dependent_features: List[str] = []
    try:
        _, R, piv = scipy_qr(M, mode="economic", pivoting=True)
        diag_r = np.abs(np.diag(R)) if R.size > 0 else np.array([])
        indep_indices = [int(piv[i]) for i in range(min(rank, len(piv)))]
        indep_set = set(indep_indices)
        independent_features = [feature_names[i] for i in indep_indices]
        dependent_features = [feature_names[i] for i in range(n) if i not in indep_set]
        # Measure collinearity risk for dependent columns using R ratio when available
        r_ratio = float(diag_r[-1] / diag_r[0]) if diag_r.size > 0 and diag_r[0] > 0 else 0.0
    except Exception:
        independent_features = feature_names[:rank]
        dependent_features = feature_names[rank:]
        r_ratio = 0.0

    # Condition number on active singular values
    nonzero_s = s[s > effective_tol]
    cond_number = float(s[0] / nonzero_s[-1]) if nonzero_s.size > 0 and s[0] > 0 else float("inf")
    full_cond = float(s[0] / s[-1]) if s.size > 0 and s[-1] > 0 else float("inf")

    explanation = _explain_rank_nullity(m, n, rank, nullity, effective_tol, dependent_features)

    return {
        "rows": int(m),
        "cols": int(n),
        "rank": rank,
        "nullity": nullity,
        "rank_plus_nullity": int(rank + nullity),
        "theorem_verified": theorem_verified,
        "effective_tolerance": effective_tol,
        "singular_values": [float(v) for v in s],
        "singular_value_ratios": [float(v / s[0]) if s.size > 0 and s[0] > 0 else 0.0 for v in s],
        "condition_number": cond_number if np.isfinite(cond_number) else None,
        "full_condition_number": full_cond if np.isfinite(full_cond) else None,
        "is_full_column_rank": bool(rank == n),
        "is_full_row_rank": bool(rank == m),
        "independent_features": independent_features,
        "dependent_features": dependent_features,
        "r_diag_ratio": r_ratio,
        "explanation": explanation,
    }


def _explain_rank_nullity(
    m: int,
    n: int,
    rank: int,
    nullity: int,
    tol: float,
    dependent_features: List[str],
) -> str:
    if nullity == 0:
        return (
            f"The {m} × {n} feature matrix has full column rank ({rank}). "
            f"All {n} feature columns are linearly independent at tolerance {tol:.2e}, "
            f"so the null space contains only the zero vector (nullity = 0). "
            f"Rank–Nullity holds: {rank} + 0 = {n}."
        )
    dep_preview = ", ".join(dependent_features[:5])
    more = f" (+{len(dependent_features) - 5} more)" if len(dependent_features) > 5 else ""
    return (
        f"The {m} × {n} feature matrix has rank {rank} and nullity {nullity} at tolerance {tol:.2e}. "
        f"This means only {rank} independent directions capture the full column space, while "
        f"{nullity} dimension(s) collapse to zero under Xv = 0. "
        f"Redundant/dependent candidate feature(s): {dep_preview}{more}. "
        f"Rank–Nullity holds: {rank} + {nullity} = {n}."
    )


def compute_null_space(
    A: Any,
    feature_names: Optional[List[str]] = None,
    tol: Optional[float] = None,
) -> Dict[str, Any]:
    """Compute an orthonormal basis N for Null(A) = {v : Av = 0} via full SVD."""
    M = validate_matrix(A, min_rows=1, min_cols=1)
    m, n = M.shape
    _, s, Vt = np.linalg.svd(M, full_matrices=True)
    effective_tol = _resolve_tolerance(s, M.shape, tol)
    rank = int(np.sum(s > effective_tol))
    nullity = int(n - rank)
    N = Vt[rank:, :].T  # shape (n, nullity)

    if feature_names is None or len(feature_names) != n:
        feature_names = [f"Feature_{i + 1}" for i in range(n)]

    if N.shape[1] > 0:
        product = M @ N
        frobenius_residual = float(np.linalg.norm(product, ord="fro"))
        max_abs_residual = float(np.max(np.abs(product)))
        orthonormality_err = float(np.linalg.norm(N.T @ N - np.eye(N.shape[1]), ord="fro"))
        verified = bool(max_abs_residual <= max(1e-6, effective_tol * 100 * max(1.0, float(np.linalg.norm(M)))))
        product_preview = np.round(product[: min(10, m), : min(10, N.shape[1])], 10).tolist()
        # Highlight top contributing features for each basis vector (up to 6)
        basis_interpretations = []
        for j in range(min(6, N.shape[1])):
            vec = N[:, j]
            order = np.argsort(np.abs(vec))[::-1][: min(4, n)]
            terms = [
                {"feature": feature_names[idx], "weight": round(float(vec[idx]), 6)}
                for idx in order
                if abs(vec[idx]) > 1e-4
            ]
            basis_interpretations.append({"basis_index": j + 1, "top_terms": terms})
    else:
        frobenius_residual = 0.0
        max_abs_residual = 0.0
        orthonormality_err = 0.0
        verified = True
        product_preview = []
        basis_interpretations = []

    interpretation = (
        "Because the null space is trivial ({0}), no non-zero linear combination of the selected features vanishes. "
        "Every column contributes a distinct mathematical direction to the feature matrix."
        if nullity == 0
        else (
            f"The null space has dimension {nullity}. Each basis column v in N satisfies A·v ≈ 0, "
            "representing a linear relationship (redundancy or collinearity) among the original features. "
            "For linear models without regularization, adding multiples of v leaves predictions unchanged."
        )
    )

    return {
        "rows": int(m),
        "cols": int(n),
        "rank": rank,
        "nullity": nullity,
        "effective_tolerance": effective_tol,
        "basis_shape": [int(N.shape[0]), int(N.shape[1])],
        "basis": np.round(N[:, : min(15, N.shape[1])], 8).tolist(),
        "basis_truncated": bool(N.shape[1] > 15),
        "feature_names": feature_names,
        "frobenius_residual": frobenius_residual,
        "max_abs_residual": max_abs_residual,
        "orthonormality_error": orthonormality_err,
        "verified": verified,
        "product_preview": product_preview,
        "basis_interpretations": basis_interpretations,
        "interpretation": interpretation,
    }


def compute_range_basis(
    A: Any,
    tol: Optional[float] = None,
) -> Dict[str, Any]:
    """Compute an orthonormal basis R for Range(A) = Col(A) via SVD."""
    M = validate_matrix(A, min_rows=1, min_cols=1)
    m, n = M.shape
    U, s, _ = np.linalg.svd(M, full_matrices=False)
    effective_tol = _resolve_tolerance(s, M.shape, tol)
    rank = int(np.sum(s > effective_tol))
    R = U[:, :rank]  # shape (m, rank)

    orthonormality_err = (
        float(np.linalg.norm(R.T @ R - np.eye(rank), ord="fro")) if rank > 0 else 0.0
    )
    ambient_dim = int(m)
    coverage_ratio = float(rank / min(m, n)) if min(m, n) > 0 else 0.0
    ambient_fraction = float(rank / m) if m > 0 else 0.0

    # Energy (squared singular value) per range basis direction
    s_sq = s[:rank] ** 2
    total_energy = float(np.sum(s ** 2)) if s.size > 0 else 0.0
    energy_share = [float(v / total_energy) if total_energy > 0 else 0.0 for v in s_sq]

    interpretation = (
        f"The range (column space) of A is a {rank}-dimensional subspace embedded inside R^{m}. "
        f"By definition, dim(Range(A)) = rank(A) = {rank}. "
        f"The orthonormal basis matrix R has shape {m} × {rank}, meaning RᵀR = I_{rank} "
        f"(orthonormality error {orthonormality_err:.2e}). "
        f"Any output vector y = A·x lies completely within the span of these {rank} orthogonal directions."
    )

    return {
        "rows": int(m),
        "cols": int(n),
        "rank": rank,
        "range_dimension": rank,
        "ambient_dimension": ambient_dim,
        "max_possible_rank": int(min(m, n)),
        "coverage_ratio": coverage_ratio,
        "ambient_fraction": ambient_fraction,
        "effective_tolerance": effective_tol,
        "basis_shape": [int(R.shape[0]), int(R.shape[1])],
        "basis_preview": np.round(R[: min(12, m), : min(12, rank)], 8).tolist(),
        "basis_truncated": bool(m > 12 or rank > 12),
        "orthonormality_error": orthonormality_err,
        "energy_share": energy_share[: min(20, len(energy_share))],
        "interpretation": interpretation,
    }


def apply_linear_transformation(
    matrix: List[List[float]],
    vectors: Optional[List[List[float]]] = None,
    u: Optional[List[float]] = None,
    v: Optional[List[float]] = None,
    scalar: float = 2.5,
    tol: Optional[float] = None,
) -> Dict[str, Any]:
    """Perform matrix-vector multiplication T(x) = Ax and verify linearity axioms."""
    A = validate_matrix(matrix, min_rows=1, min_cols=1)
    m, n = A.shape

    if not np.isfinite(scalar):
        raise ValueError("Scalar c must be a finite number.")

    # Validate or default test vectors u, v for linearity check
    if u is None:
        u_vec = np.ones(n, dtype=float)
        if n >= 2:
            u_vec[1] = 0.0
    else:
        u_vec = np.asarray(u, dtype=float).reshape(-1)
    if v is None:
        v_vec = np.zeros(n, dtype=float)
        if n >= 2:
            v_vec[1] = 1.0
        else:
            v_vec[0] = -1.0
    else:
        v_vec = np.asarray(v, dtype=float).reshape(-1)

    if u_vec.shape[0] != n or v_vec.shape[0] != n:
        raise ValueError(f"Vectors u and v must have length {n} to match the {m} × {n} matrix.")
    if not (np.isfinite(u_vec).all() and np.isfinite(v_vec).all()):
        raise ValueError("Vectors u and v must contain only finite numbers.")

    # Additivity: T(u + v) = T(u) + T(v)
    t_u = A @ u_vec
    t_v = A @ v_vec
    t_u_plus_v = A @ (u_vec + v_vec)
    t_u_plus_t_v = t_u + t_v
    additivity_err = float(np.linalg.norm(t_u_plus_v - t_u_plus_t_v))
    additivity_ok = bool(additivity_err <= 1e-8)

    # Homogeneity: T(c * u) = c * T(u)
    c = float(scalar)
    t_cu = A @ (c * u_vec)
    c_t_u = c * t_u
    homogeneity_err = float(np.linalg.norm(t_cu - c_t_u))
    homogeneity_ok = bool(homogeneity_err <= 1e-8)

    # Transform user-supplied batch of vectors
    transformed_vectors: List[Dict[str, Any]] = []
    if vectors:
        for idx, raw_vec in enumerate(vectors):
            vec = np.asarray(raw_vec, dtype=float).reshape(-1)
            if vec.shape[0] != n:
                raise ValueError(f"Input vector #{idx + 1} has length {vec.shape[0]}, expected {n}.")
            if not np.isfinite(vec).all():
                raise ValueError(f"Input vector #{idx + 1} contains non-finite values.")
            out = A @ vec
            transformed_vectors.append(
                {
                    "index": idx + 1,
                    "input": np.round(vec, 6).tolist(),
                    "output": np.round(out, 6).tolist(),
                    "input_norm": float(np.linalg.norm(vec)),
                    "output_norm": float(np.linalg.norm(out)),
                }
            )

    rank_info = compute_rank_nullity(A, tol=tol)
    determinant = float(np.linalg.det(A)) if m == n else None
    trace = float(np.trace(A)) if m == n else None

    # Grid & basis transformation data for 2D visualization
    grid_data = None
    if m == 2 and n == 2:
        grid_lines_orig = []
        grid_lines_trans = []
        coords = np.linspace(-3, 3, 7)
        samples = np.linspace(-3, 3, 25)
        for c_val in coords:
            # Horizontal line y = c_val
            h_pts = np.vstack([samples, np.full_like(samples, c_val)])
            h_tr = A @ h_pts
            grid_lines_orig.append({"x": h_pts[0].tolist(), "y": h_pts[1].tolist()})
            grid_lines_trans.append({"x": np.round(h_tr[0], 5).tolist(), "y": np.round(h_tr[1], 5).tolist()})
            # Vertical line x = c_val
            v_pts = np.vstack([np.full_like(samples, c_val), samples])
            v_tr = A @ v_pts
            grid_lines_orig.append({"x": v_pts[0].tolist(), "y": v_pts[1].tolist()})
            grid_lines_trans.append({"x": np.round(v_tr[0], 5).tolist(), "y": np.round(v_tr[1], 5).tolist()})
        e1 = np.array([1.0, 0.0])
        e2 = np.array([0.0, 1.0])
        grid_data = {
            "original_lines": grid_lines_orig,
            "transformed_lines": grid_lines_trans,
            "basis_e1": np.round(e1, 6).tolist(),
            "basis_e2": np.round(e2, 6).tolist(),
            "transformed_e1": np.round(A @ e1, 6).tolist(),
            "transformed_e2": np.round(A @ e2, 6).tolist(),
        }

    return {
        "matrix": np.round(A, 6).tolist(),
        "shape": [int(m), int(n)],
        "determinant": determinant,
        "trace": trace,
        "rank": rank_info["rank"],
        "nullity": rank_info["nullity"],
        "theorem_verified": rank_info["theorem_verified"],
        "transformed_vectors": transformed_vectors,
        "linearity_check": {
            "u": np.round(u_vec, 6).tolist(),
            "v": np.round(v_vec, 6).tolist(),
            "scalar": c,
            "t_u": np.round(t_u, 6).tolist(),
            "t_v": np.round(t_v, 6).tolist(),
            "t_u_plus_v": np.round(t_u_plus_v, 6).tolist(),
            "t_u_plus_t_v": np.round(t_u_plus_t_v, 6).tolist(),
            "additivity_error": additivity_err,
            "additivity_verified": additivity_ok,
            "t_cu": np.round(t_cu, 6).tolist(),
            "c_t_u": np.round(c_t_u, 6).tolist(),
            "homogeneity_error": homogeneity_err,
            "homogeneity_verified": homogeneity_ok,
            "is_linear": bool(additivity_ok and homogeneity_ok),
        },
        "grid_2d": grid_data,
    }
