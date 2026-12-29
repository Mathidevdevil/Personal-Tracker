import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { GlassCard } from '../components/ui/GlassCard';
import { TaskFormModal } from '../components/tasks/TaskFormModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(date, amount) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function getMonthGrid(anchorDate) {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startDay = addDays(firstOfMonth, -firstOfMonth.getDay());
  const days = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(startDay, i));
  }
  return days;
}

function getWeekDays(anchorDate) {
  const start = addDays(anchorDate, -anchorDate.getDay());
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDays(start, i));
  }
  return days;
}

function labelCase(value) {
  return value ? value.charAt(0) + value.slice(1).toLowerCase() : '';
}

export function PlannerPage() {
  const todayIso = toIsoDate(new Date());
  const [view, setView] = useState('month');
  const [anchorDate, setAnchorDate] = useState(() => parseIsoDate(todayIso));
  const [selectedIso, setSelectedIso] = useState(todayIso);

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [saving, setSaving] = useState(false);

  const visibleDays = useMemo(
    () => (view === 'month' ? getMonthGrid(anchorDate) : getWeekDays(anchorDate)),
    [view, anchorDate]
  );

  const rangeStart = toIsoDate(visibleDays[0]);
  const rangeEnd = toIsoDate(visibleDays[visibleDays.length - 1]);

  const loadRange = useCallback(async () => {
    try {
      setError('');
      const result = await apiRequest(`/tasks/range?start=${rangeStart}&end=${rangeEnd}`);
      setTasks(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || 'Could not load calendar tasks.');
    } finally {
      setLoading(false);
    }
  }, [rangeStart, rangeEnd]);

  useEffect(() => {
    loadRange();
  }, [loadRange]);

  const tasksByDate = useMemo(() => {
    const map = {};
    for (const task of tasks) {
      if (!map[task.taskDate]) map[task.taskDate] = [];
      map[task.taskDate].push(task);
    }
    return map;
  }, [tasks]);

  const selectedTasks = tasksByDate[selectedIso] || [];
  const unfinishedCount = selectedTasks.filter((t) => !t.completed).length;

  const headingLabel = useMemo(() => {
    if (view === 'month') {
      return anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    const start = visibleDays[0];
    const end = visibleDays[6];
    const sameMonth = start.getMonth() === end.getMonth();
    const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const endLabel = end.toLocaleDateString(undefined, {
      month: sameMonth ? undefined : 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${startLabel} – ${endLabel}`;
  }, [view, anchorDate, visibleDays]);

  const handleNavigate = (direction) => {
    if (view === 'month') {
      setAnchorDate(new Date(anchorDate.getFullYear(), anchorDate.getMonth() + direction, 1));
    } else {
      setAnchorDate(addDays(anchorDate, direction * 7));
    }
  };

  const handleJumpToday = () => {
    const today = parseIsoDate(todayIso);
    setAnchorDate(today);
    setSelectedIso(todayIso);
  };

  const handleSelectDay = (dateObj) => {
    const iso = toIsoDate(dateObj);
    setSelectedIso(iso);
    if (view === 'month' && dateObj.getMonth() !== anchorDate.getMonth()) {
      setAnchorDate(new Date(dateObj.getFullYear(), dateObj.getMonth(), 1));
    }
  };

  const showNotice = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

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
      await loadRange();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      setError('');
      await apiRequest(`/tasks/${task.id}/toggle`, { method: 'PATCH' });
      await loadRange();
    } catch (err) {
      setError(err.message || 'Could not update task.');
    }
  };

  const handleDelete = async (task) => {
    try {
      setError('');
      await apiRequest(`/tasks/${task.id}`, { method: 'DELETE' });
      await loadRange();
    } catch (err) {
      setError(err.message || 'Could not delete task.');
    }
  };

  const handleMoveOneTomorrow = async (task) => {
    try {
      setError('');
      await apiRequest(`/tasks/${task.id}/move-tomorrow`, { method: 'POST' });
      await loadRange();
      showNotice(`Moved "${task.title}" to the next day.`);
    } catch (err) {
      setError(err.message || 'Could not move task.');
    }
  };

  const handleMoveAllUnfinished = async () => {
    if (unfinishedCount === 0) return;
    try {
      setError('');
      const result = await apiRequest(`/tasks/move-unfinished-tomorrow?date=${selectedIso}`, {
        method: 'POST',
      });
      await loadRange();
      showNotice(`Moved ${result.movedCount} unfinished task(s) to the next day.`);
    } catch (err) {
      setError(err.message || 'Could not move unfinished tasks.');
    }
  };

  const selectedDateReadable = parseIsoDate(selectedIso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="today-stack">
      {/* Header Card */}
      <GlassCard as="header" className="planner-header-card">
        <div className="planner-header-top">
          <div>
            <h1 className="today-heading">Calendar</h1>
            <p className="today-date">{headingLabel}</p>
          </div>
          <div className="planner-view-toggle" role="tablist" aria-label="Calendar view">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'month'}
              className={`planner-toggle-btn${view === 'month' ? ' active' : ''}`}
              onClick={() => setView('month')}
            >
              Month
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'week'}
              className={`planner-toggle-btn${view === 'week' ? ' active' : ''}`}
              onClick={() => setView('week')}
            >
              Week
            </button>
          </div>
        </div>

        <div className="planner-nav-row">
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36, padding: '0 10px' }}
              onClick={() => handleNavigate(-1)}
              aria-label={view === 'month' ? 'Previous month' : 'Previous week'}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36, padding: '0 14px', fontSize: '0.84rem' }}
              onClick={handleJumpToday}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36, padding: '0 10px' }}
              onClick={() => handleNavigate(1)}
              aria-label={view === 'month' ? 'Next month' : 'Next week'}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <span className="section-count">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} in view
          </span>
        </div>
      </GlassCard>

      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="planner-notice">{notice}</div>}

      {/* Calendar Grid Card */}
      <GlassCard as="section" className="section-card" delay={0.04}>
        <div className="cal-weekdays" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <span key={day} className="cal-weekday">
              {day}
            </span>
          ))}
        </div>

        <div className={`cal-grid${view === 'week' ? ' cal-grid-week' : ''}`}>
          {visibleDays.map((dateObj) => {
            const iso = toIsoDate(dateObj);
            const dayTasks = tasksByDate[iso] || [];
            const activeCount = dayTasks.filter((t) => !t.completed).length;
            const doneCount = dayTasks.filter((t) => t.completed).length;
            const isOutside = view === 'month' && dateObj.getMonth() !== anchorDate.getMonth();
            const isToday = iso === todayIso;
            const isSelected = iso === selectedIso;

            return (
              <button
                key={iso}
                type="button"
                className={`cal-cell${isOutside ? ' outside' : ''}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}${view === 'week' ? ' cal-cell-week' : ''}`}
                onClick={() => handleSelectDay(dateObj)}
                aria-label={`${iso}: ${dayTasks.length} tasks`}
              >
                <span className="cal-day-num">{dateObj.getDate()}</span>
                {view === 'week' && dayTasks.length > 0 && (
                  <span className="cal-week-count">
                    {activeCount > 0 ? `${activeCount} open` : `${doneCount} done`}
                  </span>
                )}
                {dayTasks.length > 0 && (
                  <span className="cal-dots" aria-hidden="true">
                    {Array.from({ length: Math.min(activeCount, 3) }).map((_, i) => (
                      <span key={`a-${i}`} className="cal-dot cal-dot-active" />
                    ))}
                    {Array.from({ length: Math.min(doneCount, Math.max(0, 3 - activeCount)) }).map(
                      (_, i) => (
                        <span key={`d-${i}`} className="cal-dot cal-dot-done" />
                      )
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Selected Day Tasks Card */}
      <GlassCard as="section" className="section-card" delay={0.08}>
        <div className="section-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <h2 className="section-heading">
            <CalendarDays size={15} color="var(--accent)" />
            <span>{selectedDateReadable}</span>
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {unfinishedCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 34, padding: '0 12px', fontSize: '0.8rem' }}
                onClick={handleMoveAllUnfinished}
              >
                <ArrowRight size={14} />
                <span>Move {unfinishedCount} to next day</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: 34, padding: '0 12px', fontSize: '0.8rem' }}
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
            >
              <Plus size={14} />
              <span>Add</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="state-card">
            <div className="spinner" />
            <p style={{ margin: 0 }}>Loading calendar...</p>
          </div>
        ) : selectedTasks.length === 0 ? (
          <p className="empty-inline">
            No tasks planned for this date. Click Add or tap the + button to plan one.
          </p>
        ) : (
          <div className="checklist">
            <AnimatePresence initial={false}>
              {selectedTasks.map((task) => (
                <motion.div
                  key={task.id}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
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
                      <span className="tag">{labelCase(task.category)}</span>
                      {task.priority === 'HIGH' && <span className="tag tag-accent">High</span>}
                      {task.plannedTime && (
                        <span className="check-time">
                          <Clock size={12} />
                          {task.plannedTime.slice(0, 5)}
                        </span>
                      )}
                      {task.durationMinutes && <span>{task.durationMinutes} min</span>}
                    </div>
                  </div>

                  <div className="check-actions">
                    {!task.completed && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => handleMoveOneTomorrow(task)}
                        aria-label="Move to next day"
                        title="Move to next day"
                      >
                        <ArrowRight size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                      aria-label="Edit task"
                      title="Edit task"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDelete(task)}
                      aria-label="Delete task"
                      title="Delete task"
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
        aria-label="Plan task on selected date"
        title="Plan task on selected date"
      >
        <Plus size={26} strokeWidth={2.5} />
      </motion.button>

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveModal}
        initialTask={editingTask}
        defaultDate={selectedIso}
        saving={saving}
      />
    </div>
  );
}
