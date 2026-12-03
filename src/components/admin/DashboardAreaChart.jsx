import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { FiRotateCcw } from 'react-icons/fi';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatAxisTick(n) {
  const num = Number(n || 0);
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(num));
}

function defaultValueFormatter(val) {
  return Number(val || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/**
 * Interactive Apache ECharts Smooth Area Line Chart
 * - Smooth bright blue (#0095FF) 3.5px stroke + vertical light-blue fading gradient fill
 * - Optional second series (e.g. Dark Navy #0F2744 for Transfers)
 * - Clean white background, subtle horizontal grey grid lines, no vertical grid lines
 * - Hidden permanent markers; highlighted circle marker on hover
 * - Vertical dashed crosshair + rounded floating white tooltip with shadow
 * - Ctrl + Mouse Scroll zoom, drag-to-pan, Reset Zoom button + double-click reset
 * - Responsive via ResizeObserver
 */
export default function DashboardAreaChart({
  labels = [],
  series = [],
  height = 240,
  valueFormatter = defaultValueFormatter,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const hintTimerRef = useRef(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [showZoomHint, setShowZoomHint] = useState(false);

  // Initialize ECharts instance + ResizeObserver + wheel Ctrl-zoom guard
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const chart = echarts.init(el, null, { renderer: 'canvas' });
    chartRef.current = chart;

    const handleDataZoom = () => {
      const opt = chart.getOption();
      const dz = Array.isArray(opt?.dataZoom) ? opt.dataZoom[0] : null;
      if (dz) {
        const start = typeof dz.start === 'number' ? dz.start : 0;
        const end = typeof dz.end === 'number' ? dz.end : 100;
        setIsZoomed(start > 0.5 || end < 99.5);
      }
    };

    chart.on('datazoom', handleDataZoom);

    const handleWheel = (event) => {
      if (event.ctrlKey || event.metaKey) {
        // Prevent browser page zoom so ECharts handles Ctrl + scroll zooming cleanly
        event.preventDefault();
        setShowZoomHint(false);
      } else {
        // Let normal page scroll happen and briefly display the zoom hint
        setShowZoomHint(true);
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
        hintTimerRef.current = setTimeout(() => {
          setShowZoomHint(false);
        }, 1500);
      }
    };

    const handleDoubleClick = () => {
      chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });
      setIsZoomed(false);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('dblclick', handleDoubleClick);

    const resizeObserver = new ResizeObserver(() => {
      if (chartRef.current && !chartRef.current.isDisposed()) {
        chartRef.current.resize();
      }
    });
    resizeObserver.observe(el);

    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('dblclick', handleDoubleClick);
      resizeObserver.disconnect();
      chart.off('datazoom', handleDataZoom);
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  // Update chart option whenever real data changes
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed()) return;

    const builtSeries = series.map((s) => {
      const strokeColor = s.color || '#0095FF';
      const topFill = s.areaTopColor || 'rgba(0, 149, 255, 0.28)';
      const midFill = s.areaMidColor || 'rgba(0, 149, 255, 0.08)';
      const bottomFill = s.areaBottomColor || 'rgba(0, 149, 255, 0.0)';

      return {
        name: s.name,
        type: 'line',
        data: s.data || [],
        smooth: 0.42,
        smoothMonotone: 'x',
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: {
          color: strokeColor,
          width: s.lineWidth || 3,
          cap: 'round',
          join: 'round',
        },
        itemStyle: {
          color: '#FFFFFF',
          borderColor: strokeColor,
          borderWidth: 2.5,
        },
        emphasis: {
          focus: 'none',
          scale: 1.45,
          itemStyle: {
            color: strokeColor,
            borderColor: '#FFFFFF',
            borderWidth: 2.5,
            shadowBlur: 10,
            shadowColor: s.glowColor || 'rgba(0, 149, 255, 0.45)',
          },
        },
        areaStyle: {
          origin: 'start',
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: topFill },
            { offset: 0.65, color: midFill },
            { offset: 1, color: bottomFill },
          ]),
        },
      };
    });

    const option = {
      backgroundColor: '#FFFFFF',
      animation: true,
      animationDuration: 750,
      animationEasing: 'cubicOut',
      animationDurationUpdate: 300,
      grid: {
        top: 16,
        right: 16,
        bottom: 28,
        left: 12,
        containLabel: true,
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
        borderWidth: 1,
        padding: [11, 15],
        extraCssText:
          'border-radius: 10px; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.14), 0 4px 10px -4px rgba(15, 23, 42, 0.07); min-width: 155px;',
        axisPointer: {
          type: 'line',
          snap: true,
          lineStyle: {
            color: '#9CA3AF',
            width: 1.25,
            type: 'dashed',
          },
        },
        formatter(params) {
          const list = Array.isArray(params) ? params : [params];
          if (!list.length) return '';
          const dateLabel = escapeHtml(list[0].axisValueLabel || list[0].name || '');
          const rows = list
            .map((pt) => {
              const dotColor = escapeHtml(pt.color || '#0095FF');
              const name = escapeHtml(pt.seriesName || '');
              const formatted = escapeHtml(valueFormatter(pt.value, pt.seriesName));
              return (
                `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:5px;line-height:1.35;">` +
                `<span style="display:inline-flex;align-items:center;gap:8px;color:#334155;font-size:13px;font-weight:500;">` +
                `<span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${dotColor};flex-shrink:0;"></span>` +
                `${name}:` +
                `</span>` +
                `<span style="color:#0F172A;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;">${formatted}</span>` +
                `</div>`
              );
            })
            .join('');

          return (
            `<div style="font-family:inherit;">` +
            `<div style="color:#1E293B;font-size:13px;font-weight:700;margin-bottom:4px;">${dateLabel}</div>` +
            `${rows}` +
            `</div>`
          );
        },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: {
          color: '#64748B',
          fontSize: 11.5,
          fontWeight: 500,
          margin: 10,
        },
      },
      yAxis: {
        type: 'value',
        min: 0,
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        splitNumber: 4,
        splitLine: {
          show: true,
          lineStyle: {
            color: '#E5E7EB',
            width: 1,
          },
        },
        axisLabel: {
          color: '#64748B',
          fontSize: 11,
          fontWeight: 500,
          margin: 10,
          formatter: (val) => formatAxisTick(val),
        },
      },
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: 0,
          filterMode: 'none',
          zoomOnMouseWheel: 'ctrl',
          moveOnMouseMove: true,
          moveOnMouseWheel: false,
          preventDefaultMouseMove: false,
          minValueSpan: 1,
        },
      ],
      series: builtSeries,
    };

    chart.setOption(option, true);
    setIsZoomed(false);
  }, [labels, series, valueFormatter]);

  function handleResetZoom() {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed()) return;
    chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });
    setIsZoomed(false);
  }

  return (
    <div className="sz-adm-echart-wrap" style={{ height }}>
      <div
        ref={containerRef}
        className="sz-adm-echart-canvas"
        style={{ width: '100%', height: '100%' }}
      />
      {showZoomHint && (
        <div className="sz-adm-echart-zoom-hint" role="status" aria-live="polite">
          Use Ctrl + scroll to zoom
        </div>
      )}
      {isZoomed && (
        <button
          type="button"
          className="sz-adm-echart-reset-btn"
          onClick={handleResetZoom}
          title="Reset chart zoom"
        >
          <FiRotateCcw size={12} />
          <span>Reset Zoom</span>
        </button>
      )}
    </div>
  );
}
