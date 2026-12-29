import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Sigma } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { analysisApi, extractErrorMessage } from '../services/api';
import PlotlyChart from '../components/PlotlyChart';
import { AlertBanner, Badge, FormulaBox, LoadingState, PageHeader, StatCard } from '../components/UI';

const TOLERANCE_OPTIONS = [
  { label: 'Auto (Machine ε × max(m,n) × σ₁)', value: '' },
  { label: '1e-12 (Strict)', value: '1e-12' },
  { label: '1e-8 (High Precision)', value: '1e-8' },
  { label: '1e-4 (Moderate)', value: '1e-4' },
  { label: '1e-1 (Aggressive)', value: '0.1' },
  { label: '1.0 (Coarse Threshold)', value: '1' },
];

export default function RankNullityPage() {
  const { dataset } = useDataset();
  const [tolerance, setTolerance] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyze = async (tolValue = tolerance) => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const payload = { dataset_id: dataset.dataset_id };
      if (tolValue) payload.tolerance = Number(tolValue);
      const res = await analysisApi.rank(payload);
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
        title="Rank and Nullity Analyzer"
        subtitle="Verify the Rank–Nullity Theorem using SVD, tune numerical tolerance, and separate linearly independent from dependent feature columns."
        badge="Rank(A) + Nullity(A) = n"
        actions={
          <div className="flex items-center gap-2">
            <select
              className="input-field text-xs"
              value={tolerance}
              onChange={(e) => {
                setTolerance(e.target.value);
                analyze(e.target.value);
              }}
              aria-label="Numerical tolerance"
            >
              {TOLERANCE_OPTIONS.map((t) => (
                <option key={t.label} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={() => analyze()}>
              <RefreshCw className="w-4 h-4" /> Recompute
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Computing Singular Value Decomposition…" />}

      {result && !loading && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Matrix Rank" value={result.rank} hint={`Out of min(m,n) = ${Math.min(result.rows, result.cols)}`} icon={Sigma} accent="emerald" />
            <StatCard label="Matrix Nullity" value={result.nullity} hint={result.nullity === 0 ? 'Trivial null space' : 'Redundant dimensions'} accent={result.nullity > 0 ? 'amber' : 'emerald'} />
            <StatCard label="Total Columns (n)" value={result.cols} hint={`${result.rows} rows`} accent="blue" />
            <StatCard label="Rank + Nullity" value={result.rank_plus_nullity} hint={result.theorem_verified ? 'Matches n exactly' : 'Mismatch'} accent="emerald" />
          </div>

          <AlertBanner
            variant={result.theorem_verified ? 'success' : 'error'}
            title={result.theorem_verified ? 'Rank–Nullity Theorem Verified' : 'Theorem Verification Failed'}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-math font-semibold">
                {result.rank} + {result.nullity} = {result.cols}
              </span>
              <Badge variant="success">
                <CheckCircle2 className="w-3 h-3" /> Verified via SVD
              </Badge>
              <span className="text-xs">Tolerance: {result.effective_tolerance.toExponential(2)}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed">{result.explanation}</p>
          </AlertBanner>

          {/* Singular Values Plot */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Singular Value Spectrum (Log Scale)
              </h2>
              <Badge variant="blue">
                Condition κ: {result.full_condition_number ? result.full_condition_number.toExponential(2) : '∞'}
              </Badge>
            </div>
            <PlotlyChart
              height={340}
              data={[
                {
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Singular values σᵢ',
                  x: result.singular_values.map((_, i) => i + 1),
                  y: result.singular_values,
                  line: { color: '#3b82f6', width: 2.5 },
                  marker: {
                    size: 7,
                    color: result.singular_values.map((v) =>
                      v > result.effective_tolerance ? '#22c55e' : '#ef4444'
                    ),
                  },
                },
                {
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Tolerance threshold',
                  x: [1, result.singular_values.length],
                  y: [result.effective_tolerance, result.effective_tolerance],
                  line: { color: '#f59e0b', width: 1.5, dash: 'dash' },
                },
              ]}
              layout={{
                xaxis: { title: 'Singular Value Index (i)' },
                yaxis: { title: 'Magnitude (σᵢ)', type: 'log' },
                legend: { orientation: 'h', y: 1.12 },
              }}
            />
          </div>

          {/* Independent vs Dependent Columns */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card-surface p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Linearly Independent Pivot Features
                </h3>
                <Badge variant="success">{result.independent_features.length}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.independent_features.map((f) => (
                  <span
                    key={f}
                    className="px-2.5 py-1 rounded-md text-xs font-mono-math"
                    style={{ backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Dependent / Redundant Candidate Features
                </h3>
                <Badge variant={result.dependent_features.length > 0 ? 'warning' : 'default'}>
                  {result.dependent_features.length}
                </Badge>
              </div>
              {result.dependent_features.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No linearly dependent features detected at the current tolerance threshold.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {result.dependent_features.map((f) => (
                    <span
                      key={f}
                      className="px-2.5 py-1 rounded-md text-xs font-mono-math"
                      style={{ backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }}
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <FormulaBox
            label="Mathematical Interpretation"
            formula="rank(A) = # of σᵢ > tol   |   nullity(A) = n - rank(A)"
            description="Lowering tolerance may reveal tiny singular values caused by near-collinearity; raising tolerance treats weakly informative directions as numerically zero."
          />
        </div>
      )}
    </div>
  );
}
