import { motion } from 'framer-motion';
import { Check, Clock, Pencil, Star, Trash2 } from 'lucide-react';

function labelCase(value) {
  return value ? value.charAt(0) + value.slice(1).toLowerCase() : '';
}

export function TaskItemCard({ task, onToggleComplete, onToggleTopThree, onEdit, onDelete }) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`check-row${task.completed ? ' completed' : ''}`}
    >
      <button
        type="button"
        className={`checkbox-btn${task.completed ? ' checked' : ''}`}
        onClick={() => onToggleComplete(task)}
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        <motion.span
          initial={false}
          animate={task.completed ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.16 }}
          style={{ display: 'inline-flex' }}
        >
          <Check size={14} strokeWidth={3} />
        </motion.span>
      </button>

      <div className="check-body">
        <span className="check-title">{task.title}</span>
        <div className="check-meta">
          <span className="tag">{labelCase(task.category)}</span>
          {task.priority === 'HIGH' && <span className="tag tag-accent">High</span>}
          {task.priority === 'MEDIUM' && <span>Medium</span>}
          {task.priority === 'LOW' && <span>Low</span>}
          {task.plannedTime && (
            <span className="check-time">
              <Clock size={12} />
              {task.plannedTime.slice(0, 5)}
            </span>
          )}
          {task.durationMinutes && <span>{task.durationMinutes} min</span>}
        </div>
        {task.notes && <p className="check-notes">{task.notes}</p>}
      </div>

      <div className="check-actions">
        <button
          type="button"
          className={`icon-btn${task.isTopThree ? ' active' : ''}`}
          onClick={() => onToggleTopThree(task.id)}
          aria-label={task.isTopThree ? 'Remove from Top 3' : 'Pin to Top 3'}
          title={task.isTopThree ? 'Remove from Top 3' : 'Pin to Top 3'}
        >
          <Star size={16} fill={task.isTopThree ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(task)}
          aria-label="Edit task"
          title="Edit task"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => onDelete(task)}
          aria-label="Delete task"
          title="Delete task"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </motion.div>
  );
}
