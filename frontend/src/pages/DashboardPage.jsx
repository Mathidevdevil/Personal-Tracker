import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Clock, Download, Flame, TrendingUp } from 'lucide-react';
import { apiRequest, getToken } from '../api/client';
import { GlassCard } from '../components/ui/GlassCard';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const PIE_COLORS = ['#34d399', '#38bdf8', '#a78bfa', '#f472b6'];

export function DashboardPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const data = await apiRequest(`/dashboard/summary?year=${year}`);
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Could not load dashboard stats.');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/export/csv?type=all`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error('CSV export failed.');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `plan-tracker-${year}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Could not export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const hoursPlanned = summary ? (summary.totalPlannedMinutes / 60).toFixed(1) : '0.0';
  const nonZeroCategories = summary
    ? summary.categoryTime.filter((c) => c.minutes > 0)
    : [];

  return (
    <div className="today-stack">
      <GlassCard as="header" className="planner-header-card">
        <div className="planner-header-top">
          <div>
            <h1 className="today-heading">Stats</h1>
            <p className="today-date">Your progress, consistency, and planned time</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="select"
              style={{ width: 96, minHeight: 40 }}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Stats year"
            >
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
              <option value={2028}>2028</option>
            </select>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleExportCsv}
              disabled={exporting}
            >
              <Download size={16} />
              <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          </div>
        </div>
      </GlassCard>

      {error && <div className="alert-error">{error}</div>}

      {loading || !summary ? (
        <GlassCard className="state-card">
          <div className="spinner" />
          <p style={{ margin: 0 }}>Loading your stats...</p>
        </GlassCard>
      ) : (
        <>
          {/* KPI Summary Row */}
          <div className="stats-kpi-grid">
            <GlassCard className="stats-kpi-card">
              <TrendingUp size={18} color="var(--accent)" />
              <div className="stats-kpi-value">{summary.completionRate}%</div>
              <div className="stats-kpi-label">
                Completion ({summary.completedTasks}/{summary.totalTasks})
              </div>
            </GlassCard>
            <GlassCard className="stats-kpi-card" delay={0.04}>
              <Flame size={18} color="var(--accent)" />
              <div className="stats-kpi-value">{summary.productiveDays}</div>
              <div className="stats-kpi-label">Productive days</div>
            </GlassCard>
            <GlassCard className="stats-kpi-card" delay={0.08}>
              <Clock size={18} color="var(--accent)" />
              <div className="stats-kpi-value">{hoursPlanned}h</div>
              <div className="stats-kpi-label">Time planned</div>
            </GlassCard>
          </div>

          {/* Weekly Completion Chart */}
          <GlassCard as="section" className="section-card" delay={0.05}>
            <div className="section-header">
              <h2 className="section-heading">
                <BarChart3 size={15} color="var(--accent)" />
                <span>Last 7 days completion (%)</span>
              </h2>
            </div>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.weeklyStats}>
                  <CartesianGrid stroke="var(--divider)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--option-bg)',
                      border: '1px solid var(--border-control)',
                      borderRadius: 10,
                      color: 'var(--option-text)',
                    }}
                  />
                  <Bar dataKey="percent" name="Completed %" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Monthly Completion Chart */}
          <GlassCard as="section" className="section-card" delay={0.08}>
            <div className="section-header">
              <h2 className="section-heading">
                <TrendingUp size={15} color="var(--accent)" />
                <span>Monthly completion ({year})</span>
              </h2>
            </div>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.monthlyStats}>
                  <CartesianGrid stroke="var(--divider)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--option-bg)',
                      border: '1px solid var(--border-control)',
                      borderRadius: 10,
                      color: 'var(--option-text)',
                    }}
                  />
                  <Bar dataKey="completed" name="Tasks completed" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Time Planned by Category */}
          <GlassCard as="section" className="section-card" delay={0.1}>
            <div className="section-header">
              <h2 className="section-heading">
                <Clock size={15} color="var(--accent)" />
                <span>Time planned by category</span>
              </h2>
            </div>
            {nonZeroCategories.length === 0 ? (
              <p className="empty-inline">Plan some tasks to see your category time breakdown.</p>
            ) : (
              <div className="stats-cat-layout">
                <div style={{ width: '100%', height: 210 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroCategories}
                        dataKey="minutes"
                        nameKey="category"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {nonZeroCategories.map((entry, idx) => (
                          <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [`${value} min`, 'Planned']}
                        contentStyle={{
                          background: 'var(--option-bg)',
                          border: '1px solid var(--border-control)',
                          borderRadius: 10,
                          color: 'var(--option-text)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="stats-cat-legend">
                  {nonZeroCategories.map((entry, idx) => (
                    <div key={entry.category} className="stats-legend-row">
                      <span
                        className="stats-legend-dot"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span style={{ flex: 1 }}>{entry.category}</span>
                      <span className="section-count">
                        {(entry.minutes / 60).toFixed(1)}h ({entry.taskCount})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>

          {/* Year Heatmap */}
          <GlassCard as="section" className="section-card" delay={0.12}>
            <div className="section-header">
              <h2 className="section-heading">
                <Flame size={15} color="var(--accent)" />
                <span>{year} activity heatmap</span>
              </h2>
              <span className="section-count">{summary.productiveDays} active days</span>
            </div>
            <div className="heatmap-scroll">
              <div className="heatmap-grid" role="grid" aria-label={`${year} productivity heatmap`}>
                {summary.heatmap.map((cell) => (
                  <div
                    key={cell.date}
                    className={`heatmap-cell level-${cell.level}`}
                    title={`${cell.date}: ${cell.completedCount} completed`}
                  />
                ))}
              </div>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}
