import React, { useState, useRef } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading } from "./Reveal.jsx";

function MemberCard({ m }) {
  return (
    <div className="flex-shrink-0 flex flex-col items-center gap-3 px-4 py-6">
      <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-md bg-maroon-100">
        {m.photo ? (
          <img src={m.photo} alt={m.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-maroon-400 font-display text-2xl font-bold">
            {m.name.charAt(0)}
          </div>
        )}
      </div>
      <div className="text-center">
        <h4 className="font-display text-xl font-bold text-maroon-800 leading-tight">{m.name}</h4>
        <p className="text-xs font-semibold text-saffron-600 mt-1 uppercase tracking-wide">{m.role}</p>
      </div>
    </div>
  );
}

export default function MembersSection() {
  const { content } = useContent();
  const members = content.members || [];
  const [isPaused, setIsPaused] = useState(false);

  // Duplicate members for seamless infinite loop
  const items = [...members, ...members];

  return (
    <section id="members" className="bg-maroon-50/60 py-20 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 mb-8">
        <SectionHeading
          eyebrow="Team"
          title="Meet our members"
          description="The dedicated members who work together every year to make the celebrations successful."
        />
      </div>

      {/* Carousel wrapper — hover to pause */}
      <div
        className="relative"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <motion.div
          className="flex"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            x: {
              duration: members.length * 4,
              repeat: Infinity,
              ease: "linear",
            },
          }}
          style={{ willChange: "transform" }}
          animatePause={isPaused}
        >
          {items.map((m, i) => (
            <MemberCard key={`${m.id}-${i}`} m={m} />
          ))}
        </motion.div>

        {/* Fade edges */}
        <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-maroon-50/60 to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-maroon-50/60 to-transparent pointer-events-none" />
      </div>
    </section>
  );
}
