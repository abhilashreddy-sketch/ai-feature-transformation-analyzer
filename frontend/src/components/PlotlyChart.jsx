import React, { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { useTheme } from '../hooks/useTheme';

export default function PlotlyChart({ data, layout = {}, config = {}, height = 340, className = '' }) {
  const containerRef = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !data) return;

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
      ...layout,
    };

    // Preserve merged axis styling when caller provides partial xaxis/yaxis
    if (layout.xaxis) {
      mergedLayout.xaxis = { gridcolor: gridColor, zerolinecolor: zeroColor, ...layout.xaxis };
    }
    if (layout.yaxis) {
      mergedLayout.yaxis = { gridcolor: gridColor, zerolinecolor: zeroColor, ...layout.yaxis };
    }
    if (layout.scene) {
      mergedLayout.scene = {
        xaxis: { gridcolor: gridColor, backgroundcolor: 'rgba(0,0,0,0)', ...(layout.scene.xaxis || {}) },
        yaxis: { gridcolor: gridColor, backgroundcolor: 'rgba(0,0,0,0)', ...(layout.scene.yaxis || {}) },
        zaxis: { gridcolor: gridColor, backgroundcolor: 'rgba(0,0,0,0)', ...(layout.scene.zaxis || {}) },
        ...layout.scene,
      };
    }

    const mergedConfig = {
      responsive: true,
      displayModeBar: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      ...config,
    };

    Plotly.react(el, data, mergedLayout, mergedConfig);

    const handleResize = () => {
      Plotly.Plots.resize(el);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, layout, config, isDark]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: `${height}px` }} className={className} />;
}
