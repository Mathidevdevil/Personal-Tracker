import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Flame, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { GlassCard } from '../components/ui/GlassCard';

const CATEGORIES = ['STUDY', 'WORK', 'HEALTH', 'PERSONAL'];

function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function labelCase(value) {
  return value ? value.charAt(0) + value.slice(1).toLowerCase() : '';
}

export function HabitsPage() {
  const todayIso = getTodayIso();
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pulsingId, setPulsingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('PERSONAL');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadHabits = useCallback(async () => {
    try {
      setError('');
      const data = await apiRequest(`/habits?date=${todayIso}`);
      setHabits(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load habits.');
    } finally {
      setLoading(false);
    }
  }, [todayIso]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setCategory('HEALTH');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (habit) => {
    setEditing(habit);
    setName(habit.name || '');
    setDescription(habit.description || '');
    setCategory(habit.category || 'PERSONAL');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Habit name is required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        category,
        color: '#34d399',
      };
      if (editing) {
        await apiRequest(`/habits/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/habits', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadHabits();
    } catch (err) {
      setFormError(err.message || 'Could not save habit.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (habit) => {
    try {
      setError('');
      const updated = await apiRequest(`/habits/${habit.id}/toggle?date=${todayIso}`, {
        method: 'POST',
      });
      if (updated.currentStreak > habit.currentStreak) {
        setPulsingId(habit.id);
        window.setTimeout(() => setPulsingId(null), 500);
      }
      await loadHabits();
    } catch (err) {
      setError(err.message || 'Could not update habit.');
    }
  };

  const handleDelete = async (id) => {
    try {
      setError('');
      await apiRequest(`/habits/${id}`, { method: 'DELETE' });
      await loadHabits();
    } catch (err) {
      setError(err.message || 'Could not delete habit.');
    }
  };

  const doneCount = habits.filter((h) => h.completedOnDate).length;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak || 0), 0);

  return (
    <div className="today-stack">
      <GlassCard as="header" className="today-header-card">
        <div>
          <h1 className="today-heading">Habits</h1>
          <p className="today-date">Small daily wins that compound across the year</p>
          <p className="today-progress-note">
            {doneCount} of {habits.length} ticked today • Best streak: {bestStreak} day
            {bestStreak === 1 ? '' : 's'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} />
          <span>New habit</span>
        </button>
      </GlassCard>

      {error && <div className="alert-error">{error}</div>}

      <GlassCard as="section" className="section-card" delay={0.05}>
        <div className="section-header">
          <h2 className="section-heading">
            <Flame size={15} color="var(--accent)" />
            <span>Daily checklist</span>
          </h2>
          <span className="section-count">
            {doneCount} / {habits.length}
          </span>
        </div>

        {loading ? (
          <div className="state-card">
            <div className="spinner" />
            <p style={{ margin: 0 }}>Loading habits...</p>
          </div>
        ) : habits.length === 0 ? (
          <p className="empty-inline">
            No habits yet. Create your first habit (like coding practice, reading, or exercise).
          </p>
        ) : (
          <div className="checklist">
            <AnimatePresence initial={false}>
              {habits.map((habit) => (
                <motion.div
                  key={habit.id}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`check-row${habit.completedOnDate ? ' completed' : ''}`}
                >
                  <button
                    type="button"
                    className={`checkbox-btn${habit.completedOnDate ? ' checked' : ''}`}
                    onClick={() => handleToggle(habit)}
                    aria-label={habit.completedOnDate ? 'Uncheck habit' : 'Complete habit'}
                  >
                    {habit.completedOnDate && <Check size={14} strokeWidth={3} />}
                  </button>

                  <div className="check-body">
                    <span className="check-title">{habit.name}</span>
                    <div className="check-meta">
                      <span className="tag">{labelCase(habit.category)}</span>
                      <motion.span
                        className="tag tag-accent"
                        animate={pulsingId === habit.id ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                        transition={{ duration: 0.35 }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Flame size={12} />
                        {habit.currentStreak} day streak
                      </motion.span>
                    </div>
                    {habit.description && <p className="check-notes">{habit.description}</p>}
                  </div>

                  <div className="check-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openEdit(habit)}
                      aria-label="Edit habit"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDelete(habit.id)}
                      aria-label="Delete habit"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </GlassCard>

      <motion.button
        type="button"
        className="fab"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={openCreate}
        aria-label="Add habit"
      >
        <Plus size={26} strokeWidth={2.5} />
      </motion.button>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)} role="dialog" aria-modal="true">
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit habit' : 'New habit'}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            {formError && <div className="alert-error">{formError}</div>}
            <form className="auth-form" onSubmit={handleSave}>
              <div className="field">
                <label htmlFor="habit-name">Name</label>
                <input
                  id="habit-name"
                  className="input"
                  placeholder="e.g. Coding practice, Reading, Exercise"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  autoFocus
                />
              </div>
              <div className="field">
                <label htmlFor="habit-cat">Category</label>
                <select
                  id="habit-cat"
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
                <label htmlFor="habit-desc">Description (optional)</label>
                <textarea
                  id="habit-desc"
                  className="textarea"
                  placeholder="e.g. At least 30 minutes every day"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={255}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editing ? 'Save changes' : 'Create habit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
