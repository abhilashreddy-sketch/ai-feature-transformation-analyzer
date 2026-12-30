import React, { useEffect, useState } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { analysisApi, extractErrorMessage } from '../services/api';
import PlotlyChart from '../components/PlotlyChart';
import { AlertBanner, Badge, DataTable, FormulaBox, LoadingState, PageHeader, StatCard } from '../components/UI';

export default function PCAPage() {
  const { dataset, refreshHistory } = useDataset();
  const [nComponents, setNComponents] = useState(3);
  const [standardize, setStandardize] = useState(true);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runPCA = async (k = nComponents, std = standardize) => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const res = await analysisApi.pca({
        dataset_id: dataset.dataset_id,
        n_components: Number(k),
        standardize: std,
      });
      setResult(res);
      refreshHistory();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset) runPCA(Math.min(3, dataset.selected_features.length), standardize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.dataset_id]);

  const buildScatterTraces = (mode = '2d') => {
    const s = mode === '3d' ? result?.scatter_3d : result?.scatter_2d;
    if (!s) return [];
    if (!s.labels) {
      return [
        {
          type: mode === '3d' ? 'scatter3d' : 'scatter',
          mode: 'markers',
          x: s.x,
          y: s.y,
          ...(mode === '3d' ? { z: s.z } : {}),
          marker: { size: mode === '3d' ? 4 : 6, color: '#3b82f6', opacity: 0.78 },
        },
      ];
    }
    const groups = {};
    s.labels.forEach((lbl, idx) => {
      if (!groups[lbl]) groups[lbl] = { x: [], y: [], z: [] };
      groups[lbl].x.push(s.x[idx]);
      groups[lbl].y.push(s.y[idx]);
      if (mode === '3d') groups[lbl].z.push(s.z[idx]);
    });
    const palette = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#ef4444'];
    return Object.entries(groups).slice(0, 10).map(([lbl, pts], gi) => ({
      type: mode === '3d' ? 'scatter3d' : 'scatter',
      mode: 'markers',
      name: `Class ${lbl}`,
      x: pts.x,
      y: pts.y,
      ...(mode === '3d' ? { z: pts.z } : {}),
      marker: { size: mode === '3d' ? 4 : 6, color: palette[gi % palette.length], opacity: 0.8 },
    }));
  };

  const maxK = Math.max(1, dataset?.selected_features?.length || 10);

  const handleComponentChange = (rawVal) => {
    setNComponents(rawVal);
    const parsed = Math.max(1, Math.min(Number(rawVal) || 1, maxK));
    if (dataset && rawVal !== '' && Number.isFinite(Number(rawVal))) {
      runPCA(parsed, standardize);
    }
  };

  return (
    <div>
      <PageHeader
        title="PCA and Dimensionality Reduction"
        subtitle="Explore principal components, scree plots, cumulative explained variance, component loadings, and 2D/3D projections."
        badge="Z = X_centered · W"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={standardize}
                onChange={(e) => {
                  setStandardize(e.target.checked);
                  runPCA(nComponents, e.target.checked);
                }}
                className="accent-blue-600"
              />
              Standardize first
            </label>
            <input
              type="number"
              min={1}
              max={maxK}
              value={nComponents}
              onChange={(e) => handleComponentChange(e.target.value)}
              className="input-field w-20 font-mono-math text-xs"
              aria-label="Number of PCA components"
            />
            <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={() => runPCA()}>
              <RefreshCw className="w-4 h-4" /> Run PCA
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Computing principal component decomposition…" />}

      {result && !loading && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Reduced Dimensions" value={`${result.selected_components} / ${result.original_features}`} icon={BarChart3} accent="blue" />
            <StatCard label="Retained Variance" value={`${result.retained_variance_pct}%`} accent="emerald" />
            <StatCard label="PCs for ≥90%" value={result.components_for_90_pct} accent="blue" />
            <StatCard label="PCs for ≥95%" value={result.components_for_95_pct} accent="amber" />
          </div>

          <FormulaBox formula={result.formula} description={result.explanation} />

          {/* Scree + Cumulative */}
          <div className="card-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Scree Plot & Cumulative Explained Variance
              </h2>
              <Badge variant="blue">
                Retained: PC1–PC{result.selected_components} ({result.retained_variance_pct}%)
              </Badge>
            </div>
            <PlotlyChart
              height={340}
              data={[
                {
                  type: 'bar',
                  name: `Retained (PC1–PC${result.selected_components})`,
                  x: result.components,
                  y: result.explained_variance_ratio.map((v) => Number((v * 100).toFixed(2))),
                  marker: {
                    color: result.components.map((_, i) =>
                      i < result.selected_components ? '#3b82f6' : 'rgba(100,116,139,0.32)'
                    ),
                  },
                },
                {
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Cumulative Variance (%)',
                  x: result.components,
                  y: result.cumulative_variance_ratio.map((v) => Number((v * 100).toFixed(2))),
                  line: { color: '#22c55e', width: 2.5 },
                  marker: {
                    size: result.components.map((_, i) => (i === result.selected_components - 1 ? 12 : 7)),
                    color: result.components.map((_, i) =>
                      i === result.selected_components - 1 ? '#f59e0b' : '#22c55e'
                    ),
                    line: { color: '#0f172a', width: 1.5 },
                  },
                },
              ]}
              layout={{
                yaxis: { title: 'Variance Explained (%)', range: [0, 108] },
                legend: { orientation: 'h', y: 1.14 },
                shapes: [
                  {
                    type: 'line',
                    x0: result.selected_components - 0.5,
                    x1: result.selected_components - 0.5,
                    y0: 0,
                    y1: 105,
                    line: { color: '#f59e0b', width: 2, dash: 'dash' },
                  },
                  {
                    type: 'line',
                    x0: -0.5,
                    x1: result.components.length - 0.5,
                    y0: 95,
                    y1: 95,
                    line: { color: 'rgba(148,163,184,0.45)', width: 1, dash: 'dot' },
                  },
                ],
                annotations: [
                  {
                    x: result.selected_components - 0.5,
                    y: 103,
                    text: `k=${result.selected_components} (${result.retained_variance_pct}%)`,
                    showarrow: false,
                    font: { color: '#f59e0b', size: 11 },
                    xanchor: result.selected_components > result.components.length / 2 ? 'right' : 'left',
                  },
                ],
              }}
            />
          </div>

          {/* 2D & 3D Scatter */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card-surface p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  2D PCA Projection
                </h2>
                {result.scatter_2d.sampled && (
                  <Badge>Showing {result.scatter_2d.shown_points}/{result.scatter_2d.total_points}</Badge>
                )}
              </div>
              <PlotlyChart
                height={360}
                data={buildScatterTraces('2d')}
                layout={{
                  xaxis: { title: `PC1 (${(result.explained_variance_ratio[0] * 100).toFixed(1)}%)` },
                  yaxis: {
                    title: result.scatter_2d.has_2d
                      ? `PC2 (${(result.explained_variance_ratio[1] * 100).toFixed(1)}%)`
                      : '0',
                  },
                  legend: { orientation: 'h', y: -0.18 },
                }}
              />
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  3D PCA Projection
                </h2>
                <Badge variant={result.selected_components >= 3 && result.scatter_3d.has_3d ? 'success' : 'default'}>
                  {result.selected_components >= 3 ? 'Active (PC1–PC3)' : `k = ${result.selected_components} (< 3)`}
                </Badge>
              </div>
              {result.scatter_3d.has_3d && result.selected_components >= 3 ? (
                <PlotlyChart
                  height={360}
                  data={buildScatterTraces('3d')}
                  layout={{
                    margin: { t: 10, r: 10, b: 10, l: 10 },
                    scene: {
                      xaxis: { title: 'PC1' },
                      yaxis: { title: 'PC2' },
                      zaxis: { title: 'PC3' },
                    },
                    legend: { orientation: 'h', y: 0 },
                  }}
                />
              ) : (
                <div className="h-[360px] flex items-center justify-center text-xs text-center px-6" style={{ color: 'var(--text-muted)' }}>
                  Set PCA components to <strong>3 or higher</strong> (with at least 3 numeric features) to display the 3D PCA projection.
                </div>
              )}
            </div>
          </div>

          {/* Comparison Table */}
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Component Retention Comparison
            </h2>
            <DataTable
              columns={['components', 'explained_variance_pct', 'cumulative_variance_pct', 'dimensionality_reduction_pct']}
              rows={result.comparison}
              mono
            />
          </div>
        </div>
      )}
    </div>
  );
}
