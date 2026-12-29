import React, { useEffect, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { analysisApi, extractErrorMessage } from '../services/api';
import PlotlyChart from '../components/PlotlyChart';
import { AlertBanner, Badge, DataTable, FormulaBox, LoadingState, PageHeader, StatCard } from '../components/UI';

export default function RangePage() {
  const { dataset } = useDataset();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyze = async () => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const res = await analysisApi.range({ dataset_id: dataset.dataset_id });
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
        title="Range Analyzer"
        subtitle="Inspect the column space Range(A), orthonormal basis vectors from SVD, and output-space dimensionality."
        badge="dim(Range(A)) = rank(A)"
        actions={
          <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={analyze}>
            <RefreshCw className="w-4 h-4" /> Recompute
          </button>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Computing orthonormal column-space basis…" />}

      {result && !loading && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Range Dimension" value={result.range_dimension} hint="Equals matrix rank" icon={Activity} accent="emerald" />
            <StatCard label="Ambient Output Space" value={`ℝ^${result.ambient_dimension}`} hint="Row dimension (m)" accent="blue" />
            <StatCard label="Rank Coverage" value={`${(result.coverage_ratio * 100).toFixed(1)}%`} hint={`${result.rank} / ${result.max_possible_rank} possible`} accent="blue" />
            <StatCard label="Orthonormality Error" value={result.orthonormality_error.toExponential(2)} hint="||RᵀR - I||_F" accent="emerald" />
          </div>

          <AlertBanner variant="info" title="Relationship Between Range and Matrix Rank">
            <p className="text-xs leading-relaxed">{result.interpretation}</p>
          </AlertBanner>

          {/* Energy Share Chart */}
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Signal Energy Share per Range Basis Direction (σᵢ² / Σσ²)
            </h2>
            <PlotlyChart
              height={320}
              data={[
                {
                  type: 'bar',
                  x: result.energy_share.map((_, i) => `u${i + 1}`),
                  y: result.energy_share.map((v) => Number((v * 100).toFixed(3))),
                  marker: { color: '#3b82f6' },
                },
              ]}
              layout={{
                xaxis: { title: 'Orthonormal Basis Vector' },
                yaxis: { title: 'Energy Share (%)' },
              }}
            />
          </div>

          {/* Basis Matrix Preview */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Orthonormal Range Basis Preview (R)
              </h2>
              <Badge variant="blue">
                Full shape: {result.basis_shape[0]} × {result.basis_shape[1]}
              </Badge>
            </div>
            <DataTable
              columns={Array.from({ length: result.basis_preview[0]?.length || 0 }, (_, i) => `u${i + 1}`)}
              rows={result.basis_preview}
              mono
            />
            {result.basis_truncated && (
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                Showing top-left 12 × 12 block of the full {result.basis_shape[0]} × {result.basis_shape[1]} orthonormal matrix R.
              </p>
            )}
          </div>

          <FormulaBox
            label="Geometric Definition"
            formula="Range(A) = {Ax : x ∈ ℝⁿ} = span(u₁, u₂, …, u_r)"
            description="Every vector produced by applying the feature matrix A to a weight vector x must lie inside this r-dimensional subspace of ℝᵐ."
          />
        </div>
      )}
    </div>
  );
}
