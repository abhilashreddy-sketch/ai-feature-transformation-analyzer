import numpy as np
import pandas as pd
from src.feature_engine import transformation_summary, get_null_space, get_range_basis, transform_features, feature_report

def test_rank_nullity_theorem():
    X = np.array([[1.,2.],[2.,4.],[3.,6.]])
    s = transformation_summary(X)
    assert s["rank"] == 1
    assert s["nullity"] == 1
    assert s["rank"] + s["nullity"] == X.shape[1]

def test_null_space_basis():
    X = np.array([[1.,2.],[2.,4.],[3.,6.]])
    N = get_null_space(X)
    assert N.shape == (2,1)
    assert np.allclose(X @ N, 0, atol=1e-8)

def test_range_basis_dimensions():
    X = np.array([[1.,2.],[2.,4.],[3.,6.]])
    R = get_range_basis(X)
    assert R.shape == (3,1)
    assert np.allclose(R.T @ R, np.eye(1), atol=1e-8)

def test_standardization_shape():
    X = np.array([[1.,10.],[2.,20.],[3.,30.]])
    Z, _, _ = transform_features(X, "standardize")
    assert Z.shape == X.shape
    assert np.allclose(Z.mean(axis=0), 0, atol=1e-8)

def test_pca_shape():
    X = np.random.default_rng(1).normal(size=(20,4))
    Z, _, _ = transform_features(X, "pca", 2)
    assert Z.shape == (20,2)

def test_feature_report_drops_target():
    df = pd.DataFrame({"f1":[1,2,3], "f2":[3,4,5], "target":[0,1,0]})
    features, X, report = feature_report(df, "target")
    assert list(features.columns) == ["f1","f2"]
    assert X.shape == (3,2)
    assert report["theorem_verified"]
