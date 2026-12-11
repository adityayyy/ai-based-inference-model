"use client";

import { motion, useReducedMotion } from "framer-motion";

// A fresh template remounts on every navigation, so this runs as a page transition.
// Opacity only: a transform here would break position:fixed children.
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
