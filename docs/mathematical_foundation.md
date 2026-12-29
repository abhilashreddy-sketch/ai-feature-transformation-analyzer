# Mathematical Foundation

Given a numeric feature matrix $A \in \mathbb{R}^{m \times n}$ with $m$ observations and $n$ features:

## 1. Linear Transformation
$$T(x) = Ax$$
A map $T$ is linear if and only if for all vectors $u, v$ and scalars $c$:
- **Additivity:** $T(u + v) = T(u) + T(v)$
- **Homogeneity:** $T(cu) = cT(u)$

## 2. Singular Value Decomposition (SVD)
$$A = U \Sigma V^T$$
where $U$ and $V$ have orthonormal columns and $\Sigma$ holds the singular values $\sigma_1 \ge \sigma_2 \ge \dots \ge 0$.

## 3. Rank, Null Space, Range & Rank–Nullity Theorem
- **Rank:** $\operatorname{rank}(A) = \#\{\sigma_i > \text{tol}\}$
- **Null Space:** $\operatorname{Null}(A) = \{v \in \mathbb{R}^n : Av = 0\}$, spanned by right singular vectors for $\sigma_i \le \text{tol}$.
- **Range (Column Space):** $\operatorname{Range}(A) = \{Ax : x \in \mathbb{R}^n\}$, spanned by the first $r$ left singular vectors.
- **Rank–Nullity Theorem:**
$$\operatorname{rank}(A) + \operatorname{nullity}(A) = n$$

## 4. Affine vs. Linear vs. Nonlinear Feature Engineering
- **Standardization / Min-Max:** Include mean/min translation, so they are **affine** preprocessing operations.
- **PCA:** After centering ($X_{\text{centered}}$), projection $Z = X_{\text{centered}} W_k$ is a **linear** map onto orthogonal eigenvectors of the covariance matrix.
- **Polynomial Expansion:** Produces cross terms ($x_i x_j$), making it **nonlinear** in the original inputs.
