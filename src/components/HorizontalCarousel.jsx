import React, { useRef, useState, useEffect, useCallback } from "react";

/**
 * Reusable horizontal carousel with:
 * - Single-pass auto-scroll (loops once, then stops)
 * - Native CSS overflow-x-auto + scroll-snap
 * - Manual scroll/drag disables auto-play
 * - Gradient progress bar showing scroll position
 *
 * Props:
 *   items        — array of data items
 *   renderItem   — (item, index) => ReactNode  (receives the item)
 *   autoDuration — seconds for auto-play (default 8)
 *   cardWidth    — Tailwind class for card width (default "w-36")
 *   onItemClick  — optional (item, index) => void (clickable cards)
 *   className    — optional extra classes on the outer wrapper div
 */
export default function HorizontalCarousel({
  items,
  renderItem,
  autoDuration = 8,
  cardWidth = "w-36",
  onItemClick,
  className = "",
}) {
  const scrollRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(true);
  const animRef = useRef(null);
  const startTimeRef = useRef(null);
  const pausedAtRef = useRef(0);
  const hasManuallyScrolled = useRef(false);

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const animate = useCallback(
    (timestamp) => {
      if (!scrollRef.current) return;
      const total =
        scrollRef.current.scrollWidth - scrollRef.current.clientWidth;
      if (total <= 0) return;

      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = pausedAtRef.current + (timestamp - startTimeRef.current);
      const duration = autoDuration * 1000;
      const t = Math.min(elapsed / duration, 1);
      const easedT = easeOut(t);

      scrollRef.current.scrollLeft = easedT * total;
      setProgress(easedT);

      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setAutoPlaying(false);
      }
    },
    [autoDuration]
  );

  useEffect(() => {
    if (autoPlaying && !hasManuallyScrolled.current) {
      startTimeRef.current = null;
      pausedAtRef.current = 0;
      animRef.current = requestAnimationFrame(animate);
    } else {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    }
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [autoPlaying, animate]);

  // Pause auto-play on manual scroll
  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const total =
      scrollRef.current.scrollWidth - scrollRef.current.clientWidth;
    if (total <= 0) return;

    const current = scrollRef.current.scrollLeft;
    setProgress(current / total);
    setAutoPlaying(false);
    hasManuallyScrolled.current = true;
    pausedAtRef.current = easeOut(progress) * autoDuration * 1000;
    startTimeRef.current = null;
  }, [progress, autoDuration]);

  // Re-enable auto-play after inactivity (3s)
  useEffect(() => {
    if (!autoPlaying && hasManuallyScrolled.current) {
      const timeout = setTimeout(() => {
        hasManuallyScrolled.current = false;
        setAutoPlaying(true);
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [autoPlaying]);

  return (
    <div className={`relative ${className}`}>
      {/* Scrollable track */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex gap-4 overflow-x-auto scroll-smooth scroll-snap-x snap-mandatory px-6 pb-2 [&::-webkit-scrollbar]:hidden"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {items.map((item, i) => (
          <div
            key={`${item.id ?? i}-${i}`}
            className={`flex-shrink-0 snap-start ${cardWidth} ${
              onItemClick ? "cursor-pointer" : ""
            }`}
            onClick={onItemClick ? () => onItemClick(item, i) : undefined}
          >
            {renderItem(item, i)}
          </div>
        ))}
      </div>

      {/* Gradient progress bar */}
      <div className="mx-6 mt-4 h-1 rounded-full bg-maroon-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-maroon-600 to-teal-500 transition-all duration-75"
          style={{ width: `${Math.min(progress * 100, 100)}%` }}
        />
      </div>
    </div>
  );
}
