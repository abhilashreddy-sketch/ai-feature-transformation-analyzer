import React, { useEffect, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { analysisApi, extractErrorMessage } from '../services/api';
import { AlertBanner, Badge, DataTable, FormulaBox, LoadingState, PageHeader, StatCard } from '../components/UI';

export default function NullSpacePage() {
  const { dataset } = useDataset();
  const [tolerance, setTolerance] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyze = async (tol = tolerance) => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const payload = { dataset_id: dataset.dataset_id };
      if (tol) payload.tolerance = Number(tol);
      const res = await analysisApi.nullSpace(payload);
      setResult(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset) analyze();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.dataset_id]);

  return (
    <div>
      <PageHeader
        title="Null Space Analyzer"
        subtitle="Compute the orthonormal null-space basis N via full SVD, verify A·N ≈ 0, and interpret non-zero null-space directions."
        badge="Null(A) = {v : Av = 0}"
        actions={
          <div className="flex items-center gap-2">
            <select
              className="input-field text-xs"
              value={tolerance}
              onChange={(e) => {
                setTolerance(e.target.value);
                analyze(e.target.value);
              }}
              aria-label="Null space tolerance"
            >
              <option value="">Auto Tolerance</option>
              <option value="1e-8">1e-8 (Strict)</option>
              <option value="1e-4">1e-4 (Moderate)</option>
              <option value="0.01">1e-2 (Sensitive)</option>
              <option value="0.5">0.5 (Near-collinear)</option>
              <option value="2">2.0 (Coarse)</option>
            </select>
            <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={() => analyze()}>
              <RefreshCw className="w-4 h-4" /> Compute
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Computing null-space basis via SVD…" />}

      {result && !loading && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Null Space Dim (Nullity)" value={result.nullity} icon={Compass} accent={result.nullity > 0 ? 'amber' : 'emerald'} />
            <StatCard label="Basis Shape (n × k)" value={`${result.basis_shape[0]} × ${result.basis_shape[1]}`} accent="blue" />
            <StatCard label="Max |A·N| Residual" value={result.max_abs_residual.toExponential(2)} accent={result.verified ? 'emerald' : 'red'} />
            <StatCard label="Frobenius Residual" value={result.frobenius_residual.toExponential(2)} accent="blue" />
          </div>

          <AlertBanner
            variant={result.nullity === 0 ? 'info' : result.verified ? 'success' : 'warning'}
            title={result.nullity === 0 ? 'Trivial Null Space ({0})' : 'Non-Trivial Null Space Verified (A·N ≈ 0)'}
          >
            <p className="text-xs leading-relaxed">{result.interpretation}</p>
            <p className="mt-1.5 text-xs font-mono-math">
              Orthonormality error ||NᵀN - I|| = {result.orthonormality_error.toExponential(2)}
            </p>
          </AlertBanner>

          {result.nullity === 0 ? (
            <div className="card-surface p-8 text-center">
              <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                No non-zero null-space vectors exist at tolerance {result.effective_tolerance.toExponential(2)}.
              </p>
              <p className="text-xs max-w-xl mx-auto" style={{ color: 'var(--text-muted)' }}>
                Try increasing the tolerance threshold above (for example to 0.5 or 2.0 on the Student Performance or
                Wine dataset) to reveal near-collinear coefficient directions that almost vanish under A.
              </p>
            </div>
          ) : (
            <>
              <div className="card-surface p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Null-Space Basis Matrix N
                  </h2>
                  <Badge variant="blue">{result.basis_shape[1]} basis vector(s)</Badge>
                </div>
                <DataTable
                  columns={['Feature', ...Array.from({ length: result.basis[0]?.length || 0 }, (_, i) => `v${i + 1}`)]}
                  rows={result.feature_names.map((name, rowIdx) => [name, ...(result.basis[rowIdx] || [])])}
                  mono
                />
              </div>

              {result.basis_interpretations?.length > 0 && (
                <div className="card-surface p-5">
                  <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Dominant Feature Contributions per Basis Vector
                  </h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {result.basis_interpretations.map((bi) => (
                      <div key={bi.basis_index} className="card-muted p-3.5">
                        <p className="text-xs font-mono-math font-semibold mb-2" style={{ color: 'var(--accent-blue)' }}>
                          Null Vector v{bi.basis_index}
                        </p>
                        <ul className="space-y-1 text-xs">
                          {bi.top_terms.map((t) => (
                            <li key={t.feature} className="flex justify-between font-mono-math">
                              <span style={{ color: 'var(--text-secondary)' }}>{t.feature}</span>
                              <span style={{ color: t.weight >= 0 ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                                {t.weight >= 0 ? '+' : ''}
                                {t.weight}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.product_preview?.length > 0 && (
                <div className="card-surface p-5">
                  <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                    Verification Matrix Preview: A · N ≈ 0
                  </h2>
                  <DataTable
                    columns={Array.from({ length: result.product_preview[0].length }, (_, i) => `(A·N)[${i + 1}]`)}
                    rows={result.product_preview}
                    mono
                  />
                </div>
              )}
            </>
          )}

          <FormulaBox
            label="Why Null Space Matters in ML"
            formula="X(w + v) = Xw + Xv = Xw   ∀ v ∈ Null(X)"
            description="When a feature matrix has a non-trivial null space, linear regression weights are non-unique along null-space directions. Regularization (Ridge/L2) or PCA resolves this ambiguity."
          />
        </div>
      )}
    </div>
  );
}
