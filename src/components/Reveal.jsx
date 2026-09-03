import React from "react";
import { motion } from "framer-motion";

export function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ eyebrow, title, description }) {
  return (
    <Reveal className="max-w-2xl mb-10">
      <p className="text-saffron-600 font-semibold text-sm uppercase tracking-wide">{eyebrow}</p>
      <h2 className="text-3xl sm:text-4xl font-bold text-maroon-900 mt-2">{title}</h2>
      {description && <p className="text-maroon-700/80 mt-3">{description}</p>}
    </Reveal>
  );
}
