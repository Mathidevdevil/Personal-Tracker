import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const CATEGORIES = ['STUDY', 'WORK', 'HEALTH', 'PERSONAL'];
const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

export function TaskFormModal({ isOpen, onClose, onSave, initialTask, defaultDate, saving }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('PERSONAL');
  const [priority, setPriority] = useState('MEDIUM');
  const [taskDate, setTaskDate] = useState(defaultDate);
  const [plannedTime, setPlannedTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [notes, setNotes] = useState('');
  const [isTopThree, setIsTopThree] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialTask) {
      setTitle(initialTask.title || '');
      setCategory(initialTask.category || 'PERSONAL');
      setPriority(initialTask.priority || 'MEDIUM');
      setTaskDate(initialTask.taskDate || defaultDate);
      setPlannedTime(initialTask.plannedTime ? initialTask.plannedTime.slice(0, 5) : '');
      setDurationMinutes(initialTask.durationMinutes || 30);
      setNotes(initialTask.notes || '');
      setIsTopThree(Boolean(initialTask.isTopThree));
    } else {
      setTitle('');
      setCategory('PERSONAL');
      setPriority('MEDIUM');
      setTaskDate(defaultDate);
      setPlannedTime('');
      setDurationMinutes(30);
      setNotes('');
      setIsTopThree(false);
    }
  }, [isOpen, initialTask, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    if (Number(durationMinutes) < 5 || Number(durationMinutes) > 720) {
      setError('Duration must be between 5 and 720 minutes.');
      return;
    }

    try {
      setError('');
      await onSave({
        title: title.trim(),
        category,
        priority,
        taskDate,
        plannedTime: plannedTime || null,
        durationMinutes: Number(durationMinutes) || 30,
        notes: notes.trim() || null,
        isTopThree,
        reminderEnabled: initialTask ? Boolean(initialTask.reminderEnabled) : false,
      });
    } catch (err) {
      setError(err.message || 'Could not save task.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{initialTask ? 'Edit Task' : 'New Task'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="task-title">Title</label>
            <input
              id="task-title"
              className="input"
              placeholder="What do you want to finish?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={160}
              autoFocus
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="task-category">Category</label>
              <select
                id="task-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0) + c.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="task-date">Date</label>
              <input
                id="task-date"
                type="date"
                className="input"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="task-time">Planned time</label>
              <input
                id="task-time"
                type="time"
                className="input"
                value={plannedTime}
                onChange={(e) => setPlannedTime(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="task-duration">Duration (minutes)</label>
            <input
              id="task-duration"
              type="number"
              min={5}
              max={720}
              step={5}
              className="input"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="task-notes">Notes</label>
            <textarea
              id="task-notes"
              className="textarea"
              placeholder="Optional details, links, or checklist..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={isTopThree}
              onChange={(e) => setIsTopThree(e.target.checked)}
            />
            <span>Pin to Top 3 goals for this day</span>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : initialTask ? 'Save changes' : 'Add task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
