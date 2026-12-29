"""Unit tests for the numerical linear algebra and transformation services."""
import numpy as np
import pytest

from app.services.math_engine import (
    apply_linear_transformation,
    compute_null_space,
    compute_range_basis,
    compute_rank_nullity,
)
from app.services.pca_service import compute_pca_analysis
from app.services.transformation_service import apply_feature_transformation


def test_rank_nullity_deficient_matrix():
    A = np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0], [3.0, 6.0, 9.0]])
    res = compute_rank_nullity(A, feature_names=["a", "b", "c"])
    assert res["rank"] == 1
    assert res["nullity"] == 2
    assert res["rank_plus_nullity"] == 3
    assert res["theorem_verified"] is True
    assert len(res["independent_features"]) == 1
    assert len(res["dependent_features"]) == 2


def test_null_space_residual():
    A = np.array([[1.0, 2.0], [2.0, 4.0], [3.0, 6.0]])
    res = compute_null_space(A, feature_names=["x1", "x2"])
    assert res["basis_shape"] == [2, 1]
    assert res["verified"] is True
    assert res["max_abs_residual"] < 1e-8
    N = np.array(res["basis"])
    assert np.allclose(A @ N, 0.0, atol=1e-7)


def test_range_basis_orthonormal():
    A = np.array([[1.0, 0.0], [0.0, 2.0], [1.0, 2.0]])
    res = compute_range_basis(A)
    assert res["rank"] == 2
    assert res["range_dimension"] == 2
    assert res["ambient_dimension"] == 3
    assert res["orthonormality_error"] < 1e-10


def test_linear_transformation_axioms():
    rotation_90 = [[0.0, -1.0], [1.0, 0.0]]
    res = apply_linear_transformation(
        matrix=rotation_90,
        vectors=[[1.0, 0.0], [2.0, 3.0]],
        u=[1.0, 2.0],
        v=[-3.0, 1.0],
        scalar=3.0,
    )
    assert res["linearity_check"]["additivity_verified"] is True
    assert res["linearity_check"]["homogeneity_verified"] is True
    assert res["linearity_check"]["is_linear"] is True
    assert res["transformed_vectors"][0]["output"] == [0.0, 1.0]
    assert res["grid_2d"] is not None
    assert abs(res["determinant"] - 1.0) < 1e-8


def test_linear_transformation_rejects_mismatched_vectors():
    with pytest.raises(ValueError, match="length"):
        apply_linear_transformation(matrix=[[1, 0], [0, 1]], vectors=[[1, 2, 3]])


def test_feature_transformations():
    rng = np.random.default_rng(0)
    X = rng.normal(loc=10.0, scale=3.0, size=(30, 4))
    names = ["f1", "f2", "f3", "f4"]

    z_std = apply_feature_transformation(X, names, "standardize")
    assert z_std["transformation_type"] == "Affine Preprocessing"
    assert z_std["transformed_shape"] == [30, 4]

    z_mm = apply_feature_transformation(X, names, "minmax", minmax_min=0, minmax_max=1)
    assert z_mm["transformed_shape"] == [30, 4]

    z_pca = apply_feature_transformation(X, names, "pca", n_components=2)
    assert z_pca["transformed_shape"] == [30, 2]
    assert "Linear" in z_pca["transformation_type"]

    z_poly = apply_feature_transformation(X, names, "polynomial", poly_degree=2)
    assert z_poly["transformed_shape"] == [30, 14]
    assert "Nonlinear" in z_poly["transformation_type"]

    W = np.ones((4, 2)).tolist()
    z_custom = apply_feature_transformation(X, names, "custom_projection", custom_matrix=W)
    assert z_custom["transformed_shape"] == [30, 2]


def test_pca_analysis_variance_monotone():
    rng = np.random.default_rng(7)
    X = rng.normal(size=(40, 5))
    res = compute_pca_analysis(X, ["a", "b", "c", "d", "e"], n_components=3)
    assert res["selected_components"] == 3
    cum = res["cumulative_variance_ratio"]
    assert abs(cum[-1] - 1.0) < 1e-4
    assert all(cum[i] <= cum[i + 1] + 1e-9 for i in range(len(cum) - 1))
    assert res["scatter_3d"]["has_3d"] is True
