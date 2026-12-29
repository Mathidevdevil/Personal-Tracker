import { useCallback, useEffect, useState } from 'react';
import { Check, Plus, Target, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { GlassCard } from '../components/ui/GlassCard';

const CATEGORIES = ['STUDY', 'WORK', 'HEALTH', 'PERSONAL'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function labelCase(value) {
  return value ? value.charAt(0) + value.slice(1).toLowerCase() : '';
}

export function GoalsPage() {
  const [year, setYear] = useState(2027);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Yearly goal modal
  const [yearlyOpen, setYearlyOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('PERSONAL');
  const [saving, setSaving] = useState(false);

  // Monthly goal inline add
  const [activeYearlyId, setActiveYearlyId] = useState(null);
  const [monthlyTitle, setMonthlyTitle] = useState('');
  const [monthlyMonth, setMonthlyMonth] = useState(1);

  const loadGoals = useCallback(async () => {
    try {
      setError('');
      const data = await apiRequest(`/goals?year=${year}`);
      setGoals(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load goals.');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleCreateYearly = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await apiRequest('/goals/yearly', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          category,
          year,
          status: 'IN_PROGRESS',
        }),
      });
      setTitle('');
      setDescription('');
      setYearlyOpen(false);
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Could not create yearly goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteYearly = async (id) => {
    try {
      await apiRequest(`/goals/yearly/${id}`, { method: 'DELETE' });
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Could not delete goal.');
    }
  };

  const handleAddMonthly = async (e, yearlyId) => {
    e.preventDefault();
    if (!monthlyTitle.trim()) return;
    try {
      setError('');
      await apiRequest(`/goals/yearly/${yearlyId}/monthly`, {
        method: 'POST',
        body: JSON.stringify({
          title: monthlyTitle.trim(),
          month: Number(monthlyMonth),
          status: 'IN_PROGRESS',
        }),
      });
      setMonthlyTitle('');
      setActiveYearlyId(null);
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Could not add monthly goal.');
    }
  };

  const handleToggleMonthly = async (mg) => {
    try {
      const nextStatus = mg.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
      await apiRequest(`/goals/monthly/${mg.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: mg.title,
          month: mg.month,
          status: nextStatus,
        }),
      });
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Could not update monthly goal.');
    }
  };

  const handleDeleteMonthly = async (id) => {
    try {
      await apiRequest(`/goals/monthly/${id}`, { method: 'DELETE' });
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Could not delete monthly goal.');
    }
  };

  return (
    <div className="today-stack">
      <GlassCard as="header" className="planner-header-card">
        <div className="planner-header-top">
          <div>
            <h1 className="today-heading">{year} Goals</h1>
            <p className="today-date">Break big yearly goals into monthly milestones</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="select"
              style={{ width: 96, minHeight: 40 }}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Goal year"
            >
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
              <option value={2028}>2028</option>
            </select>
            <button type="button" className="btn btn-primary" onClick={() => setYearlyOpen(true)}>
              <Plus size={18} />
              <span>New goal</span>
            </button>
          </div>
        </div>
      </GlassCard>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <GlassCard className="state-card">
          <div className="spinner" />
          <p style={{ margin: 0 }}>Loading goals...</p>
        </GlassCard>
      ) : goals.length === 0 ? (
        <GlassCard className="section-card">
          <p className="empty-inline">
            No {year} goals yet. Tap &ldquo;New goal&rdquo; to set your first yearly focus.
          </p>
        </GlassCard>
      ) : (
        goals.map((goal, idx) => (
          <GlassCard key={goal.id} as="section" className="section-card" delay={idx * 0.04}>
            <div className="section-header" style={{ alignItems: 'flex-start', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Target size={16} color="var(--accent)" />
                  <h2 style={{ margin: 0, fontSize: '1.12rem', color: 'var(--text-heading)' }}>
                    {goal.title}
                  </h2>
                  <span className="tag">{labelCase(goal.category)}</span>
                </div>
                {goal.description && (
                  <p className="check-notes" style={{ marginTop: 6 }}>
                    {goal.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="icon-btn danger"
                onClick={() => handleDeleteYearly(goal.id)}
                aria-label="Delete yearly goal"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="goal-progress-wrap">
              <div className="section-header">
                <span className="section-count">
                  {goal.linkedTasks > 0
                    ? `${goal.completedTasks} / ${goal.linkedTasks} linked tasks`
                    : `${goal.monthlyGoals.filter((m) => m.status === 'COMPLETED').length} / ${
                        goal.monthlyGoals.length
                      } monthly milestones`}
                </span>
                <span className="today-progress-note" style={{ margin: 0 }}>
                  {goal.percent}%
                </span>
              </div>
              <div className="goal-progress-track">
                <div className="goal-progress-fill" style={{ width: `${goal.percent}%` }} />
              </div>
            </div>

            {/* Monthly Milestones */}
            <div className="checklist">
              {goal.monthlyGoals.map((mg) => (
                <div
                  key={mg.id}
                  className={`check-row${mg.status === 'COMPLETED' ? ' completed' : ''}`}
                >
                  <button
                    type="button"
                    className={`checkbox-btn${mg.status === 'COMPLETED' ? ' checked' : ''}`}
                    onClick={() => handleToggleMonthly(mg)}
                    aria-label="Toggle monthly goal"
                  >
                    {mg.status === 'COMPLETED' && <Check size={14} strokeWidth={3} />}
                  </button>
                  <div className="check-body">
                    <span className="check-title">{mg.title}</span>
                    <div className="check-meta">
                      <span className="tag tag-accent">{MONTHS[mg.month - 1]}</span>
                      {mg.linkedTasks > 0 && (
                        <span>
                          {mg.completedTasks}/{mg.linkedTasks} tasks
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDeleteMonthly(mg.id)}
                    aria-label="Delete monthly goal"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            {activeYearlyId === goal.id ? (
              <form
                onSubmit={(e) => handleAddMonthly(e, goal.id)}
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
              >
                <input
                  className="input"
                  style={{ flex: 1, minWidth: 160 }}
                  placeholder="Monthly milestone..."
                  value={monthlyTitle}
                  onChange={(e) => setMonthlyTitle(e.target.value)}
                  autoFocus
                />
                <select
                  className="select"
                  style={{ width: 92 }}
                  value={monthlyMonth}
                  onChange={(e) => setMonthlyMonth(Number(e.target.value))}
                >
                  {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-primary">
                  Add
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setActiveYearlyId(null)}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ minHeight: 36, fontSize: '0.84rem' }}
                  onClick={() => {
                    setActiveYearlyId(goal.id);
                    setMonthlyTitle('');
                    setMonthlyMonth(new Date().getMonth() + 1);
                  }}
                >
                  <Plus size={15} />
                  <span>Add monthly milestone</span>
                </button>
              </div>
            )}
          </GlassCard>
        ))
      )}

      {yearlyOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setYearlyOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New {year} goal</h2>
              <button type="button" className="icon-btn" onClick={() => setYearlyOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form className="auth-form" onSubmit={handleCreateYearly}>
              <div className="field">
                <label htmlFor="goal-title">Title</label>
                <input
                  id="goal-title"
                  className="input"
                  placeholder="e.g. Build 3 full-stack projects"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={160}
                  required
                  autoFocus
                />
              </div>
              <div className="field">
                <label htmlFor="goal-cat">Category</label>
                <select
                  id="goal-cat"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {labelCase(c)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="goal-desc">Description (optional)</label>
                <textarea
                  id="goal-desc"
                  className="textarea"
                  placeholder="Why this goal matters..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setYearlyOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Create goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
