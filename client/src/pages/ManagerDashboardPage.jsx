import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { getManagerDashboard } from '../services/dashboardService';

const riskColors = { LOW: '#00ff66', MEDIUM: '#fbbf24', HIGH: '#fb7185' };
const chartText = '#a7f3d0';
const tooltipStyle = {
  backgroundColor: '#040704',
  border: '1px solid #00ff66',
  borderRadius: '8px',
  color: '#ecfdf5',
  fontSize: '12px'
};

function MetricCard({ label, value, accent = 'text-cyan-400' }) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value}</p>
    </article>
  );
}

function ChartCard({ title, children }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
      <h2 className="mb-4 text-lg font-semibold text-slate-100">{title}</h2>
      <div className="h-72 w-full">{children}</div>
    </section>
  );
}

export default function ManagerDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getManagerDashboard().then(setDashboard).catch((requestError) => {
      setError(requestError.response?.data?.message || 'Unable to load department metrics.');
    });
  }, []);

  if (error) return <div className="rounded-xl border border-rose-800 bg-rose-950/30 p-5 text-rose-200">{error}</div>;
  if (!dashboard) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-300">Loading department awareness metrics…</div>;

  const { metrics, charts } = dashboard;
  const totalRiskCount = (charts.riskDistribution || []).reduce((sum, item) => sum + (item.value || 0), 0);

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Department overview</p>
        <h1 className="mt-2 text-3xl font-bold">Team security awareness dashboard</h1>
        <p className="mt-2 text-slate-400">Track department readiness, training progress, and routine simulation outcomes for your assigned team.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Team members" value={metrics.totalEmployees} />
        <MetricCard label="Active employees" value={metrics.activeEmployees} />
        <MetricCard label="High risk" value={metrics.highRiskEmployees} accent="text-rose-400" />
        <MetricCard label="Training completion" value={`${metrics.trainingCompletion}%`} accent="text-emerald-400" />
        <MetricCard label="Average score" value={metrics.averageScore} accent="text-violet-400" />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Risk distribution">
          {totalRiskCount === 0 ? (
            <div className="grid h-full place-items-center text-sm text-slate-400">No risk assessments recorded yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.riskDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={3}
                  label={({ name, value }) => (value > 0 ? `${name}: ${value}` : '')}
                  labelLine={false}
                >
                  {charts.riskDistribution.map((entry) => (
                    <Cell key={entry.name} fill={riskColors[entry.name] || '#00ff66'} stroke="#040704" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#ecfdf5' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#a7f3d0' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Top risk contributors">
          {!charts.teamRisk?.length ? (
            <div className="grid h-full place-items-center text-sm text-slate-400">No team risk records yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.teamRisk} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid stroke="#1a331c" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" interval={0} tick={{ fill: chartText, fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: chartText, fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#ecfdf5' }} labelStyle={{ color: '#00ff66', fontWeight: 600 }} cursor={{ fill: 'rgba(0, 255, 102, 0.08)' }} />
                <Bar dataKey="score" name="Risk score" minPointSize={4} radius={[4, 4, 0, 0]}>
                  {charts.teamRisk.map((entry) => <Cell key={entry.name} fill={riskColors[entry.riskTier] || '#00ff66'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Average risk score trend">
          {!charts.riskTrend?.length ? (
            <div className="grid h-full place-items-center text-sm text-slate-400">No trend points recorded yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.riskTrend} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid stroke="#1a331c" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fill: chartText, fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: chartText, fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#ecfdf5' }} labelStyle={{ color: '#00ff66', fontWeight: 600 }} />
                <Line
                  type="monotone"
                  dataKey="averageScore"
                  name="Average score"
                  stroke="#00ff66"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#00ff66', stroke: '#040704', strokeWidth: 2 }}
                  activeDot={{ r: 7, fill: '#ecfdf5' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">Assessment breakdown</h2>
          <div className="grid gap-4 pt-1">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-sm text-slate-400">Assessed employees</p>
              <p className="mt-2 text-2xl font-bold text-cyan-400">{metrics.assessedEmployees}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-sm text-slate-400">Medium & low risk employees</p>
              <p className="mt-2 text-2xl font-bold text-emerald-400">{metrics.mediumRiskEmployees + metrics.lowRiskEmployees}</p>
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}
