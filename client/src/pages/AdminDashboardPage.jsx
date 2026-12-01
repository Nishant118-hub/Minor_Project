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
import { getAdminDashboard } from '../services/dashboardService';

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

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className="h-72 w-full">{children}</div>
    </section>
  );
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminDashboard().then(setDashboard).catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load dashboard data.'));
  }, []);

  if (error) return <div className="rounded-xl border border-rose-800 bg-rose-950/30 p-5 text-rose-200">{error}</div>;
  if (!dashboard) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-300">Loading organization awareness metrics…</div>;

  const { metrics, charts } = dashboard;
  const totalRiskCount = (charts.riskDistribution || []).reduce((sum, item) => sum + (item.value || 0), 0);

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Organization overview</p>
        <h1 className="mt-2 text-3xl font-bold">Security awareness dashboard</h1>
        <p className="mt-2 text-slate-400">Monitor training progress and controlled-simulation outcomes across your organization.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total employees" value={metrics.totalEmployees} />
        <MetricCard label="Active employees" value={metrics.activeEmployees} />
        <MetricCard label="High risk" value={metrics.highRiskEmployees} accent="text-rose-400" />
        <MetricCard label="Training completion" value={`${metrics.trainingCompletion}%`} accent="text-emerald-400" />
        <MetricCard label="Campaigns" value={metrics.campaigns} accent="text-violet-400" />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Risk distribution" subtitle="Employees segmented by AI risk tier">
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

        <ChartCard title="Department risk comparison" subtitle="Average risk score per department (0–100)">
          {!charts.departmentComparison?.length ? (
            <div className="grid h-full place-items-center text-sm text-slate-400">No departments found.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.departmentComparison} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid stroke="#1a331c" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="department"
                  interval={0}
                  tick={{ fill: chartText, fontSize: 11 }}
                  tickFormatter={(val) => (val.length > 16 ? `${val.slice(0, 15)}…` : val)}
                />
                <YAxis domain={[0, 100]} tick={{ fill: chartText, fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#ecfdf5' }} labelStyle={{ color: '#00ff66', fontWeight: 600 }} cursor={{ fill: 'rgba(0, 255, 102, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#a7f3d0' }} />
                <Bar dataKey="averageRisk" name="Average risk" fill="#00ff66" minPointSize={4} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Campaign click and report rates" subtitle="Click rate vs safe reporting rate across simulations">
          {!charts.campaignPerformance?.length ? (
            <div className="grid h-full place-items-center text-sm text-slate-400">No active simulation campaigns yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.campaignPerformance} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid stroke="#1a331c" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="campaign"
                  interval={0}
                  tick={{ fill: chartText, fontSize: 10 }}
                  tickFormatter={(val) => (val.length > 12 ? `${val.slice(0, 11)}…` : val)}
                />
                <YAxis domain={[0, 100]} tick={{ fill: chartText, fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#ecfdf5' }} labelStyle={{ color: '#00ff66', fontWeight: 600 }} cursor={{ fill: 'rgba(0, 255, 102, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#a7f3d0' }} />
                <Bar dataKey="clickRate" name="Click rate %" fill="#fb7185" minPointSize={3} radius={[4, 4, 0, 0]} />
                <Bar dataKey="reportRate" name="Report rate %" fill="#00ff66" minPointSize={3} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Average risk score trend" subtitle="Organization risk posture over time">
          {!charts.riskTrend?.length ? (
            <div className="grid h-full place-items-center text-sm text-slate-400">No risk trend points recorded yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.riskTrend} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid stroke="#1a331c" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fill: chartText, fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: chartText, fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#ecfdf5' }} labelStyle={{ color: '#00ff66', fontWeight: 600 }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#a7f3d0' }} />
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
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Low risk employees" value={metrics.lowRiskEmployees} accent="text-emerald-400" />
        <MetricCard label="Average click rate" value={`${metrics.averageClickRate}%`} accent="text-rose-400" />
        <MetricCard label="Average report rate" value={`${metrics.averageReportRate}%`} accent="text-emerald-400" />
      </section>
    </div>
  );
}
