"""Core numerical engine for AI Feature Transformation Analyzer."""
from __future__ import annotations
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler, MinMaxScaler, PolynomialFeatures
from sklearn.decomposition import PCA

def validate_features(X):
    X = np.asarray(X, dtype=float)
    if X.ndim != 2 or X.shape[0] < 2 or X.shape[1] < 1:
        raise ValueError("Feature data must be a 2D matrix with at least 2 rows and 1 column.")
    if not np.isfinite(X).all():
        raise ValueError("Feature matrix contains missing or infinite values. Clean it first.")
    return X

def transformation_summary(X, tol=None):
    X = validate_features(X)
    rank = int(np.linalg.matrix_rank(X, tol=tol))
    nullity = int(X.shape[1] - rank)
    U, s, Vt = np.linalg.svd(X, full_matrices=False)
    return {
        "samples": X.shape[0], "features": X.shape[1],
        "rank": rank, "nullity": nullity,
        "singular_values": s,
        "theorem_verified": rank + nullity == X.shape[1],
        "rank_plus_nullity": rank + nullity
    }

def get_null_space(X, rcond=None):
    """Return an orthonormal basis for null(X), i.e. coefficient directions Xv=0."""
    X = validate_features(X)
    _, s, Vt = np.linalg.svd(X, full_matrices=True)
    if s.size == 0:
        return np.eye(X.shape[1])
    threshold = (np.finfo(float).eps * max(X.shape) * s[0]) if rcond is None else rcond * s[0]
    rank = int(np.sum(s > threshold))
    return Vt[rank:, :].T

def get_range_basis(X, tol=None):
    """Orthonormal basis for the column space of X."""
    X = validate_features(X)
    U, s, _ = np.linalg.svd(X, full_matrices=False)
    threshold = (np.finfo(float).eps * max(X.shape) * s[0]) if tol is None and s.size else (tol or 0)
    rank = int(np.sum(s > threshold))
    return U[:, :rank]

def transform_features(X, method="standardize", n_components=2):
    X = validate_features(X)
    if method == "standardize":
        model = StandardScaler()
        Z = model.fit_transform(X)
        return Z, model, "Standardization centers each feature and scales it to unit variance."
    if method == "minmax":
        model = MinMaxScaler()
        Z = model.fit_transform(X)
        return Z, model, "Min-Max scaling maps each feature into the selected numeric interval."
    if method == "pca":
        k = max(1, min(int(n_components), X.shape[1], X.shape[0]))
        scaler = StandardScaler()
        Xs = scaler.fit_transform(X)
        model = PCA(n_components=k)
        Z = model.fit_transform(Xs)
        return Z, (scaler, model), "PCA projects standardized observations onto principal component directions."
    if method == "polynomial":
        model = PolynomialFeatures(degree=2, include_bias=False)
        Z = model.fit_transform(X)
        return Z, model, "Polynomial feature expansion adds degree-2 interaction and squared features; this is nonlinear in the original inputs."
    raise ValueError("Unknown transformation method.")

def feature_report(df, target=None):
    numeric = df.select_dtypes(include=np.number).copy()
    if target and target in numeric.columns:
        numeric = numeric.drop(columns=[target])
    numeric = numeric.replace([np.inf, -np.inf], np.nan).dropna(axis=1, how="all")
    numeric = numeric.fillna(numeric.median(numeric_only=True))
    if numeric.shape[1] == 0:
        raise ValueError("No usable numeric feature columns were found.")
    X = validate_features(numeric.to_numpy())
    return numeric, X, transformation_summary(X)
