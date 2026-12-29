import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { analysisApi, extractErrorMessage } from '../services/api';
import PlotlyChart from '../components/PlotlyChart';
import { AlertBanner, Badge, LoadingState, PageHeader } from '../components/UI';

export default function VisualizationStudioPage() {
  const { dataset } = useDataset();
  const [corr, setCorr] = useState(null);
  const [rank, setRank] = useState(null);
  const [pca, setPca] = useState(null);
  const [selectedDist, setSelectedDist] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadAll = async () => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const [c, r, p] = await Promise.all([
        analysisApi.correlation({ dataset_id: dataset.dataset_id }),
        analysisApi.rank({ dataset_id: dataset.dataset_id }),
        analysisApi.pca({ dataset_id: dataset.dataset_id, n_components: Math.min(3, dataset.selected_features.length) }),
      ]);
      setCorr(c);
      setRank(r);
      setPca(p);
      setSelectedDist(0);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.dataset_id]);

  const activeDist = corr?.distributions?.[selectedDist];

  return (
    <div>
      <PageHeader
        title="Visualization Studio"
        subtitle="Unified interactive Plotly charts synchronized with your active dataset and selected numeric features."
        badge="Live Charts"
        actions={
          <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={loadAll}>
            <RefreshCw className="w-4 h-4" /> Refresh Studio
          </button>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Rendering synchronized charts…" />}

      {!loading && corr && rank && pca && (
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Correlation Heatmap */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Feature Correlation Heatmap
              </h2>
              <Badge>{corr.strong_pairs.length} strong pairs</Badge>
            </div>
            <PlotlyChart
              height={360}
              data={[
                {
                  type: 'heatmap',
                  z: corr.matrix,
                  x: corr.features,
                  y: corr.features,
                  colorscale: 'RdBu',
                  zmin: -1,
                  zmax: 1,
                  reversescale: true,
                },
              ]}
              layout={{
                margin: { t: 20, r: 20, b: 90, l: 95 },
                xaxis: { tickangle: -40 },
              }}
            />
          </div>

          {/* Singular Value Spectrum */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Singular Value Spectrum
              </h2>
              <Badge variant="success">
                Rank {rank.rank} · Nullity {rank.nullity}
              </Badge>
            </div>
            <PlotlyChart
              height={360}
              data={[
                {
                  type: 'scatter',
                  mode: 'lines+markers',
                  x: rank.singular_values.map((_, i) => i + 1),
                  y: rank.singular_values,
                  line: { color: '#3b82f6', width: 2.5 },
                  marker: { size: 7, color: '#22c55e' },
                },
              ]}
              layout={{
                xaxis: { title: 'Index' },
                yaxis: { title: 'Singular Value (log)', type: 'log' },
              }}
            />
          </div>

          {/* PCA Scatter */}
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Feature-Space PCA Projection
            </h2>
            <PlotlyChart
              height={340}
              data={[
                {
                  type: 'scatter',
                  mode: 'markers',
                  x: pca.scatter_2d.x,
                  y: pca.scatter_2d.y,
                  text: pca.scatter_2d.labels || undefined,
                  marker: { size: 6, color: '#3b82f6', opacity: 0.78 },
                },
              ]}
              layout={{
                xaxis: { title: 'PC1' },
                yaxis: { title: 'PC2' },
              }}
            />
          </div>

          {/* Feature Distribution */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Feature Distribution
              </h2>
              <select
                className="input-field text-xs py-1"
                value={selectedDist}
                onChange={(e) => setSelectedDist(Number(e.target.value))}
                aria-label="Select feature distribution"
              >
                {corr.distributions.map((d, i) => (
                  <option key={d.feature} value={i}>
                    {d.feature}
                  </option>
                ))}
              </select>
            </div>
            {activeDist && (
              <PlotlyChart
                height={340}
                data={[
                  {
                    type: 'bar',
                    x: activeDist.bin_centers,
                    y: activeDist.counts,
                    marker: { color: '#3b82f6', opacity: 0.85 },
                  },
                ]}
                layout={{
                  xaxis: { title: activeDist.feature },
                  yaxis: { title: 'Frequency' },
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
