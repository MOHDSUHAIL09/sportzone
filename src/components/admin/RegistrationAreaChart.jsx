import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const val = Number(payload[0]?.value ?? 0);

  return (
    <div className="sz-sa-chart-tooltip">
      <div className="sz-sa-chart-tooltip-date">{label}</div>
      <div className="sz-sa-chart-tooltip-row">
        <span className="sz-sa-chart-tooltip-dot" />
        <span className="sz-sa-chart-tooltip-name">Registrations:</span>
        <strong className="sz-sa-chart-tooltip-val">
          {val.toLocaleString('en-IN')}
        </strong>
      </div>
    </div>
  );
}

export default function RegistrationAreaChart({ data = [] }) {
  const chartData = data.map((pt) => ({
    date: pt.label || pt.date || '',
    registrations: Number(pt.registrations || 0),
  }));

  const maxVal = chartData.reduce((acc, item) => Math.max(acc, item.registrations), 0);
  const yMax = maxVal <= 4 ? Math.max(4, maxVal + 1) : Math.ceil((maxVal + 1) / 2) * 2;

  return (
    <div className="sz-sa-rechart-box">
      <ResponsiveContainer width="100%" height={224}>
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 14, left: -16, bottom: 4 }}
        >
          <defs>
            <linearGradient id="szRegAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0755FF" stopOpacity={0.3} />
              <stop offset="55%" stopColor="#00C9E8" stopOpacity={0.14} />
              <stop offset="100%" stopColor="#00C9E8" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="#E5EAF2"
            strokeDasharray="0"
          />
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            interval={0}
            tick={{
              fill: '#101828',
              fontSize: 12,
              fontWeight: 700,
              fontFamily: 'Georgia, serif',
            }}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            domain={[0, yMax]}
            axisLine={false}
            tickLine={false}
            tick={{
              fill: '#101828',
              fontSize: 12,
              fontWeight: 700,
              fontFamily: 'Georgia, serif',
            }}
            dx={-4}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{
              stroke: '#94A3B8',
              strokeWidth: 1,
              strokeDasharray: '4 4',
            }}
          />
          <Area
            type="monotone"
            dataKey="registrations"
            name="Registrations"
            stroke="#0755FF"
            strokeWidth={2.6}
            fill="url(#szRegAreaFill)"
            dot={{
              r: 4.5,
              fill: '#0755FF',
              stroke: '#FFFFFF',
              strokeWidth: 1.5,
            }}
            activeDot={{
              r: 6.5,
              fill: '#0755FF',
              stroke: '#FFFFFF',
              strokeWidth: 2.5,
            }}
            isAnimationActive={true}
            animationDuration={650}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
