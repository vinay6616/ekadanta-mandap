import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useContent } from "../context/ContentContext.jsx";

function getTimeLeft(targetISO) {
  const diff = Math.max(0, new Date(targetISO).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function TimeBox({ value, label }) {
  return (
    <div className="flex flex-col items-center bg-white/10 backdrop-blur-md rounded-xl px-4 py-3 min-w-[70px] border border-white/20">
      <span className="text-2xl sm:text-3xl font-bold text-white font-display">
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-[11px] uppercase tracking-wide text-white/80">{label}</span>
    </div>
  );
}

export default function Hero() {
  const { content } = useContent();
  const { hero, site } = content;
  const [t, setT] = useState(() => getTimeLeft(hero.eventDateISO));

  useEffect(() => {
    const id = setInterval(() => setT(getTimeLeft(hero.eventDateISO)), 1000);
    return () => clearInterval(id);
  }, [hero.eventDateISO]);

  return (
    <section id="top" className="relative min-h-[92vh] flex items-end overflow-hidden">
      <motion.img
        src={hero.bgImage}
        alt=""
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8, ease: "easeOut" }}
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-maroon-900 via-maroon-900/70 to-maroon-900/20" />

      <div className="relative z-10 max-w-6xl mx-auto px-6 pb-16 pt-32 w-full">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-saffron-400 font-medium tracking-wide"
        >
          {hero.locationLine}
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-white/70 text-sm mt-1"
        >
          {hero.kicker}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-5xl sm:text-7xl font-extrabold text-white mt-3"
        >
          {site.name}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-white/85 max-w-xl mt-4 text-lg"
        >
          {hero.tagline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-wrap gap-3 mt-6"
        >
          <a href="#idols" className="px-6 py-3 rounded-full bg-white text-maroon-800 font-semibold hover:bg-white/90 transition">
            View Gallery
          </a>
          <a href="#donate" className="px-6 py-3 rounded-full bg-saffron-500 text-white font-semibold hover:bg-saffron-600 transition">
            Support Next Year
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-10"
        >
          <p className="text-white/70 text-sm mb-2">{hero.eventLabel}</p>
          <div className="flex gap-3">
            <TimeBox value={t.days} label="Days" />
            <TimeBox value={t.hours} label="Hours" />
            <TimeBox value={t.minutes} label="Minutes" />
            <TimeBox value={t.seconds} label="Seconds" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
