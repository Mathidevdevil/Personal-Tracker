import { motion } from 'framer-motion';

export function GlassCard({
  as = 'div',
  children,
  className = '',
  hoverLift = false,
  delay = 0,
  ...rest
}) {
  const Component = motion[as] || motion.div;

  return (
    <Component
      className={`glass-card${className ? ` ${className}` : ''}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hoverLift ? { y: -2 } : undefined}
      whileTap={hoverLift ? { y: 0, scale: 0.99 } : undefined}
      {...rest}
    >
      {children}
    </Component>
  );
}
