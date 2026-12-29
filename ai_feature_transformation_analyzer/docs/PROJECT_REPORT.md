# Project Report: AI Feature Transformation Analyzer

## Abstract
The AI Feature Transformation Analyzer is an interactive educational and analytical application that connects linear algebra with machine learning feature engineering. It accepts tabular datasets, extracts numeric features, applies common transformations, and analyzes matrix rank, null space, range and nullity. It uses NumPy, pandas, SciPy-compatible numerical methods, scikit-learn, Matplotlib, Seaborn and Streamlit.

## Problem Statement
Machine-learning datasets often contain features with different scales, correlated information and redundant dimensions. Students may apply preprocessing without understanding the underlying matrix operations. This project makes feature transformations and dimensionality visible while demonstrating the Rank–Nullity Theorem on a real feature matrix.

## Objectives
1. Load real or user-provided tabular data.
2. Represent numeric features as a matrix X.
3. Apply standardization, min-max scaling, PCA and polynomial expansion.
4. Compute rank, nullity, null-space and range bases.
5. Verify rank(X)+nullity(X)=number of columns.
6. Visualize singular values, correlations and PCA projections.
7. Demonstrate an optional baseline classifier.

## Mathematical Foundation
An m×n matrix X represents a linear map from R^n to R^m. Null(X)={v∈R^n:Xv=0}. Range(X)={Xv:v∈R^n}, which is the column space. Rank is the dimension of the range; nullity is the dimension of the null space. The Rank–Nullity Theorem states rank(X)+nullity(X)=n.

For data, columns correspond to features and rows correspond to observations. A non-zero null-space direction represents a linear combination of feature columns that is zero across the observed rows (subject to numerical tolerance). Rank therefore measures the number of linearly independent feature directions in the matrix.

## Transformations
- Standardization: subtracts each feature mean and divides by standard deviation. This is an affine preprocessing step.
- Min-max scaling: maps each feature into a bounded interval; also an affine preprocessing step.
- PCA: after centering/scaling, projects observations onto principal component directions using a linear projection.
- Polynomial expansion: creates squared and interaction features; it is nonlinear in the original variables.

## Architecture
1. Data layer: built-in scikit-learn datasets or uploaded CSV.
2. Preprocessing layer: numeric feature selection, missing-value handling and transformation.
3. Mathematical engine: NumPy SVD, matrix rank, null-space and range calculations.
4. Visualization layer: Matplotlib and Seaborn.
5. Interface layer: Streamlit.
6. Validation: pytest.

## Demonstration
Use the Wine dataset, exclude the target column, and analyze its numeric feature matrix. Select PCA with two components to view a low-dimensional projection. The app separately reports the original feature matrix rank and nullity and checks that their sum equals the number of original feature columns.

## Testing
Tests verify the theorem, null-space property XN≈0, orthonormality and expected dimension of the range basis, standardization shape, PCA output shape and target-column exclusion.

## Limitations
Numerical rank depends on floating-point tolerance. Highly correlated or nearly dependent features can make rank sensitive to tolerance. PCA is unsupervised and does not guarantee improved predictive performance. The baseline classifier is illustrative and should be evaluated with suitable cross-validation for serious model comparison.

## Future Scope
Add user-selectable rank tolerance, feature importance, supervised feature selection, cross-validation comparisons, downloadable reports, 3D PCA, and explainable AI summaries.

## Conclusion
The project demonstrates how matrix theory supports practical AI workflows. It links feature matrices, linear transformations, rank, nullity, range and PCA to real dataset analysis.
