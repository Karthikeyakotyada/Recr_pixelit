import React from 'react';
import { motion } from 'framer-motion';

/**
 * React Bits-inspired subtle text reveal that respects reduced motion
 * via <MotionConfig reducedMotion="user">.
 */
export default function BlurText({ text = '', className = '', delay = 0 }) {
  const words = String(text).split(' ');
  return (
    <span className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{
            duration: 0.45,
            delay: delay + idx * 0.06,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="inline-block mr-[0.26em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}
