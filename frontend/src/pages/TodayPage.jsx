import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Flame, ListChecks, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressRing } from '../components/today/ProgressRing';
import { TaskItemCard } from '../components/today/TaskItemCard';
import { TaskFormModal } from '../components/tasks/TaskFormModal';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function labelCase(value) {
  return value ? value.charAt(0) + value.slice(1).toLowerCase() : '';
}

export function TodayPage() {
  const todayIso = getTodayIso();

  const [data, setData] = useState({
    date: todayIso,
    total: 0,
    completed: 0,
    percent: 0,
    topThree: [],
    tasks: [],
  });
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [saving, setSaving] = useState(false);

  const [undoToast, setUndoToast] = useState(null);
  const undoTimerRef = useRef(null);

  const showUndoToast = (label, onUndo) => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    setUndoToast({ label, onUndo });
    undoTimerRef.current = window.setTimeout(() => setUndoToast(null), 4500);
  };

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      setError('');
      const [result, habitList] = await Promise.all([
        apiRequest(`/tasks?date=${todayIso}`),
        apiRequest(`/habits?date=${todayIso}`),
      ]);
      setData(result);
      setHabits(Array.isArray(habitList) ? habitList : []);
    } catch (err) {
      setError(err.message || 'Could not load today’s tasks.');
    } finally {
      setLoading(false);
    }
  }, [todayIso]);

  const handleToggleHabit = async (habit) => {
    try {
      setError('');
      await apiRequest(`/habits/${habit.id}/toggle?date=${todayIso}`, { method: 'POST' });
      const habitList = await apiRequest(`/habits?date=${todayIso}`);
      setHabits(Array.isArray(habitList) ? habitList : []);
    } catch (err) {
      setError(err.message || 'Could not update habit.');
    }
  };

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleSaveModal = async (payload) => {
    setSaving(true);
    try {
      if (editingTask) {
        await apiRequest(`/tasks/${editingTask.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      setEditingTask(null);
      await loadTasks();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      setError('');
      await apiRequest(`/tasks/${task.id}/toggle`, { method: 'PATCH' });
      await loadTasks();
    } catch (err) {
      setError(err.message || 'Could not update task.');
    }
  };

  const handleToggleTopThree = async (taskId) => {
    try {
      setError('');
      await apiRequest(`/tasks/${taskId}/top-three`, { method: 'PATCH' });
      await loadTasks();
    } catch (err) {
      setError(err.message || 'Could not update Top 3 goals.');
    }
  };

  const handleDelete = async (task) => {
    try {
      setError('');
      await apiRequest(`/tasks/${task.id}`, { method: 'DELETE' });
      await loadTasks();
      showUndoToast('Task deleted', async () => {
        setUndoToast(null);
        await apiRequest('/tasks', {
          method: 'POST',
          body: JSON.stringify({
            title: task.title,
            category: task.category,
            priority: task.priority,
            taskDate: task.taskDate,
            plannedTime: task.plannedTime || null,
            durationMinutes: task.durationMinutes || 30,
            notes: task.notes || null,
            isTopThree: Boolean(task.isTopThree),
            reminderEnabled: Boolean(task.reminderEnabled),
          }),
        });
        await loadTasks();
      });
    } catch (err) {
      setError(err.message || 'Could not delete task.');
    }
  };

  return (
    <div className="today-stack">
      {/* Glass Header with Date & Progress Ring */}
      <GlassCard as="header" className="today-header-card" hoverLift>
        <div>
          <h1 className="today-heading">Today</h1>
          <p className="today-date">{formatReadableDate(todayIso)}</p>
          <p className="today-progress-note">
            {data.completed} of {data.total} tasks completed
          </p>
        </div>
        <ProgressRing percent={data.percent} />
      </GlassCard>

      {error && <div className="alert-error">{error}</div>}

      {/* Top 3 Goals Card */}
      <GlassCard as="section" className="section-card" hoverLift delay={0.05}>
        <div className="section-header">
          <h2 className="section-heading">
            <Star size={15} color="var(--accent)" />
            <span>Top 3 goals</span>
          </h2>
          <span className="section-count">{data.topThree.length} / 3</span>
        </div>

        {data.topThree.length === 0 ? (
          <p className="empty-inline">
            Star up to 3 tasks below to keep your main priorities here.
          </p>
        ) : (
          <div className="checklist">
            <AnimatePresence initial={false}>
              {data.topThree.map((task) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`check-row${task.completed ? ' completed' : ''}`}
                >
                  <button
                    type="button"
                    className={`checkbox-btn${task.completed ? ' checked' : ''}`}
                    onClick={() => handleToggleComplete(task)}
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {task.completed && <Check size={14} strokeWidth={3} />}
                  </button>
                  <div className="check-body">
                    <span className="check-title">{task.title}</span>
                    <div className="check-meta">
                      <span className="tag tag-accent">{labelCase(task.category)}</span>
                      {task.plannedTime && (
                        <span className="check-time">
                          <Clock size={12} />
                          {task.plannedTime.slice(0, 5)}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </GlassCard>

      {/* Task List Card */}
      <GlassCard as="section" className="section-card" delay={0.1}>
        <div className="section-header">
          <h2 className="section-heading">
            <ListChecks size={15} color="var(--accent)" />
            <span>Tasks</span>
          </h2>
          <span className="section-count">{data.tasks.length}</span>
        </div>

        {loading ? (
          <div className="state-card">
            <div className="spinner" />
            <p style={{ margin: 0 }}>Loading tasks...</p>
          </div>
        ) : data.tasks.length === 0 ? (
          <p className="empty-inline">
            No tasks yet. Tap the + button to add your first task for today.
          </p>
        ) : (
          <div className="checklist">
            <AnimatePresence initial={false}>
              {data.tasks.map((task) => (
                <TaskItemCard
                  key={task.id}
                  task={task}
                  onToggleComplete={handleToggleComplete}
                  onToggleTopThree={handleToggleTopThree}
                  onEdit={(t) => {
                    setEditingTask(t);
                    setModalOpen(true);
                  }}
                  onDelete={handleDelete}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </GlassCard>

      {/* Habits Card */}
      <GlassCard as="section" className="section-card" hoverLift delay={0.14}>
        <div className="section-header">
          <h2 className="section-heading">
            <Flame size={15} color="var(--accent)" />
            <span>Habits</span>
          </h2>
          <Link
            to="/habits"
            style={{
              fontSize: '0.84rem',
              color: 'var(--accent)',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Manage
          </Link>
        </div>
        {habits.length === 0 ? (
          <p className="empty-inline">
            No habits yet. Tap Manage to create daily habits and track streaks.
          </p>
        ) : (
          <div className="checklist">
            {habits.map((habit) => (
              <div
                key={habit.id}
                className={`check-row${habit.completedOnDate ? ' completed' : ''}`}
              >
                <button
                  type="button"
                  className={`checkbox-btn${habit.completedOnDate ? ' checked' : ''}`}
                  onClick={() => handleToggleHabit(habit)}
                  aria-label={habit.completedOnDate ? 'Uncheck habit' : 'Complete habit'}
                >
                  {habit.completedOnDate && <Check size={14} strokeWidth={3} />}
                </button>
                <div className="check-body">
                  <span className="check-title">{habit.name}</span>
                  <div className="check-meta">
                    <span className="tag tag-accent">
                      <Flame size={11} style={{ marginRight: 3 }} />
                      {habit.currentStreak} day streak
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Round Floating + Button */}
      <motion.button
        type="button"
        className="fab"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
        aria-label="Add task"
        title="Add task"
      >
        <Plus size={26} strokeWidth={2.5} />
      </motion.button>

      {/* Undo Bar */}
      <AnimatePresence>
        {undoToast && (
          <motion.div
            key="undo-bar"
            className="undo-bar"
            initial={{ opacity: 0, y: 12, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 10, x: '-50%' }}
            transition={{ duration: 0.18 }}
            role="status"
          >
            <span>{undoToast.label}</span>
            <button type="button" className="undo-link" onClick={undoToast.onUndo}>
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveModal}
        initialTask={editingTask}
        defaultDate={todayIso}
        saving={saving}
      />
    </div>
  );
}
