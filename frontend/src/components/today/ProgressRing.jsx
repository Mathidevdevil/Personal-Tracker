import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';

const SIZE = 96;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({ percent = 0 }) {
  const safePercent = Math.max(0, Math.min(100, percent));
  const offset = CIRCUMFERENCE * (1 - safePercent / 100);
  const count = useMotionValue(0);
  const [displayPercent, setDisplayPercent] = useState(0);

  useEffect(() => {
    const controls = animate(count, safePercent, {
      duration: 0.35,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayPercent(Math.round(latest)),
    });
    return () => controls.stop();
  }, [count, safePercent]);

  return (
    <div
      className="progress-ring-wrap"
      role="progressbar"
      aria-valuenow={safePercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${safePercent}% of today's tasks completed`}
    >
      <svg className="progress-ring-svg" width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={STROKE}
        />
        <motion.circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="progress-ring-label">
        <span className="progress-ring-num">{displayPercent}%</span>
        <span className="progress-ring-sub">done</span>
      </div>
    </div>
  );
}
