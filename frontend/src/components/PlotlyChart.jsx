import React, { useEffect, useRef, useState } from 'react';
import * as PlotlyModule from 'plotly.js-dist-min';
import { useTheme } from '../hooks/useTheme';

// Resolve Plotly cleanly across Vite dev (ESM/CJS interop) and production builds
const Plotly = PlotlyModule.default?.react
  ? PlotlyModule.default
  : PlotlyModule.react
  ? PlotlyModule
  : window.Plotly;

export default function PlotlyChart({ data, layout = {}, config = {}, height = 340, className = '' }) {
  const containerRef = useRef(null);
  const { isDark } = useTheme();
  const [chartError, setChartError] = useState('');

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !data || data.length === 0) return;

    if (!Plotly || typeof Plotly.react !== 'function') {
      setChartError('Plotly visualization library failed to initialize.');
      return;
    }

    setChartError('');

    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.16)';
    const zeroColor = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.35)';

    const mergedLayout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: {
        family: '"Fira Sans", system-ui, sans-serif',
        color: textColor,
        size: 12,
      },
      margin: { t: 36, r: 20, b: 48, l: 56 },
      autosize: true,
      ...layout,
      xaxis: {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        ...(layout.xaxis || {}),
      },
      yaxis: {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        ...(layout.yaxis || {}),
      },
    };

    if (layout.scene) {
      mergedLayout.scene = {
        ...layout.scene,
        xaxis: {
          gridcolor: gridColor,
          backgroundcolor: 'rgba(0,0,0,0)',
          ...(layout.scene.xaxis || {}),
        },
        yaxis: {
          gridcolor: gridColor,
          backgroundcolor: 'rgba(0,0,0,0)',
          ...(layout.scene.yaxis || {}),
        },
        zaxis: {
          gridcolor: gridColor,
          backgroundcolor: 'rgba(0,0,0,0)',
          ...(layout.scene.zaxis || {}),
        },
      };
    }

    const mergedConfig = {
      responsive: true,
      displayModeBar: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      ...config,
    };

    try {
      const maybePromise = Plotly.react(el, data, mergedLayout, mergedConfig);
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch((err) => {
          setChartError(err?.message || 'Chart rendering error.');
        });
      }
    } catch (err) {
      setChartError(err?.message || 'Chart rendering error.');
    }

    const handleResize = () => {
      try {
        if (containerRef.current && Plotly.Plots?.resize) {
          Plotly.Plots.resize(containerRef.current);
        }
      } catch {
        // ignore resize errors on unmounted nodes
      }
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, layout, config, isDark]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      try {
        if (el && Plotly && typeof Plotly.purge === 'function') {
          Plotly.purge(el);
        }
      } catch {
        // ignore purge errors
      }
    };
  }, []);

  if (chartError) {
    return (
      <div
        style={{ width: '100%', height: `${height}px` }}
        className={`flex items-center justify-center rounded-lg text-xs p-4 text-center card-muted ${className}`}
      >
        <span style={{ color: 'var(--accent-amber)' }}>Chart unavailable: {chartError}</span>
      </div>
    );
  }

  return <div ref={containerRef} style={{ width: '100%', height: `${height}px` }} className={className} />;
}
