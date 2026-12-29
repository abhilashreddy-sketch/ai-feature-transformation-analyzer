import React, { useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { analysisApi, extractErrorMessage } from '../services/api';
import { AlertBanner, Badge, DataTable, LoadingState, PageHeader, StatCard } from '../components/UI';

export default function AIInsightsPage() {
  const { dataset } = useDataset();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadInsights = async () => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const res = await analysisApi.insights({ dataset_id: dataset.dataset_id });
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset) loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.dataset_id]);

  return (
    <div>
      <PageHeader
        title="AI Insights"
        subtitle="Educational, strictly data-driven interpretations derived directly from computed rank, nullity, correlation, and PCA metrics."
        badge="Evidence-Based"
        actions={
          <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={loadInsights}>
            <RefreshCw className="w-4 h-4" /> Regenerate Insights
          </button>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Synthesizing evidence-based insights…" />}

      {data && !loading && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Independent Dims" value={data.summary_metrics.rank} icon={Sparkles} accent="emerald" />
            <StatCard label="Nullity" value={data.summary_metrics.nullity} accent={data.summary_metrics.nullity > 0 ? 'amber' : 'emerald'} />
            <StatCard label="Strong Corr. Pairs" value={data.summary_metrics.strong_correlations} accent="blue" />
            <StatCard label="PCs for ≥95% Var." value={`${data.summary_metrics.components_for_95_pct} / ${data.summary_metrics.features}`} accent="blue" />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {data.insights.map((ins) => (
              <div key={ins.title} className="card-surface p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant={ins.severity === 'success' ? 'success' : ins.severity === 'warning' ? 'warning' : 'blue'}>
                    {ins.category}
                  </Badge>
                </div>
                <h3 className="text-sm font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  {ins.title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {ins.message}
                </p>
              </div>
            ))}
          </div>

          {data.top_correlated_pairs?.length > 0 && (
            <div className="card-surface p-5">
              <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                Top Strongly Correlated Feature Pairs (|r| ≥ 0.70)
              </h2>
              <DataTable columns={['feature_a', 'feature_b', 'correlation']} rows={data.top_correlated_pairs} mono />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
